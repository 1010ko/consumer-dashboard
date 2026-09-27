#!/usr/bin/env node
/**
 * apiErrors 语言包覆盖检查（无测试框架，直接 `node scripts/check-api-error-i18n.mjs` 跑）。
 *
 * # 为什么要有这个检查
 *
 * 后端铁律：只返稳定错误码 reason + metadata，**不返面向用户的自然语言**
 * （message 仅供日志/调试）。所以 reason → 文案的映射是前端的责任；
 * 漏一个 reason，用户界面上就会冒出一句英文 message（如 `payment password wrong`），
 * 或者更糟——空白。
 *
 * # 检查四件事
 *
 * 1. **必备集覆盖**：消费端会碰到的 reason 在 zh-CN / en-US 两个语言包里都有文案。
 * 2. **两语言对齐**：zh 有 en 没有（或反过来）= 半截翻译，切到另一种语言就露馅。
 * 3. **非空**：文案不能是空串。
 * 4. **reason 真实存在**（软检查，仅警告）：语言包里的 key 必须是后端真出现过的
 *    reason 值——拼错的 key 永远不会命中，静默失效。
 *
 * # 「必备集」从哪来（不是手抄后端全量码表）
 *
 * 自动从 backend 仓推导，两部分：
 *   a. `app/consumer-bff/api/v1/error_codes.go` 的全部值 —— consumer-bff 自产码，
 *      定义上就是消费端会收到的。
 *   b. `app/consumer-bff/internal/**\/*.go` 里引用到的下游域 reason 常量，
 *      按常量名到各域 error_codes.go 里解析成**值**（后端有别名常量，
 *      如 `USER_COUPON_STATUS_INVALID = "COUPON_NOT_APPLICABLE"`，
 *      对外契约是值不是常量名）。
 *      **_test.go 一并算**：BFF 对下游码是「原样冒泡」，业务代码里根本不点名它们，
 *      点名的地方恰恰是 `error_codes_test.go` / 各 route 的 passthrough 测试——
 *      那才是「消费端会收到哪些码」的登记处。只扫非测试文件会漏掉
 *      INSUFFICIENT_BALANCE / CARD_SECRET_MASKED / AFTER_SALE_* 等一大批真会碰到的码。
 * 再加 c. `BUBBLED_THROUGH` —— consumer-bff 不点名、由领域服务直接冒泡到消费端的少数码
 *      （支付密码那组、注册冲突、验证码作废等），只能手工登记，每条都写清出处。
 *
 * # backend 仓路径
 *
 * 默认 `~/project/fulomax/backend`，env `BACKEND` 覆盖（后端改动还在功能分支的
 * worktree 上时就靠它指过去）。取不到就跳过依赖 backend 的检查（1 的 a/b 部分与 4），
 * 其余照常跑，不假红。
 *
 * 检查 4 是**警告不是失败**：后端仓可能还没合入某个新 reason（前端先补文案很正常），
 * 那种情况报 FAIL 只会逼人把检查关掉。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

const CANDIDATES = [process.env.BACKEND, join(homedir(), 'project/fulomax/backend')].filter(Boolean)
const isBackend = (p) => existsSync(join(p, 'app/consumer-bff'))
const BACKEND = CANDIDATES.find(isBackend)
// 显式指了 BACKEND 却不是个 backend 仓 → 说出来，别悄悄回落到默认路径
// （后端在功能分支 worktree 上时就靠这个 env 指过去，指错了必须看得见）
const badOverride = process.env.BACKEND && !isBackend(process.env.BACKEND) ? process.env.BACKEND : ''

/**
 * 由领域服务直接冒泡、consumer-bff 源码里不点名的 reason。
 * 每条注明出处，方便日后核对；后端删码时检查 4 会以警告提示这里该跟着删。
 */
const BUBBLED_THROUGH = [
  // 支付密码（iam api/iam/v1/error_codes.go；service/consumer_auth.go toPaymentPasswordErr）
  'PAYMENT_PASSWORD_MISSING',
  // 注册/换绑冲突（iam service/iam.go toKratosErr）
  'CONSUMER_USER_EMAIL_EXISTS',
  'CONSUMER_USER_PHONE_EXISTS',
  // 验证码整张作废（iam service/iam.go codeAttemptsExceededErr，429）
  'VERIFY_CODE_ATTEMPTS_EXCEEDED',
  // 券（marketing api/marketing/v1/error_codes.go，领券/用券懒惰判断）
  'COUPON_EXPIRED',
  'COUPON_NOT_FOUND',
  'USER_COUPON_NOT_FOUND',
  // 支付（payment service/payment_integration.go、routing_binding.go）
  'PAY_STATUS_INVALID',
  'PAYMENT_DAILY_LIMIT_EXCEEDED',
  'PAYMENT_ORDER_NOT_FOUND',
  'RECHARGE_ORDER_NOT_FOUND',
  // 订单（order service/order.go，支付成功事件到达时订单已不可支付）
  'ORDER_NOT_PAYABLE',
  // 售后凭证上传直传 resource（app/resource/api/gen/go/v1/error_codes.go）
  'RESOURCE_POLICY_NOT_FOUND',
  'RESOURCE_CHECKSUM_REQUIRED',
  'RESOURCE_FILE_NOT_FOUND',
]

/**
 * 检查 4（key 必须能在 backend 找到）的豁免名单：
 * - `unknown`：前端自造的通用兜底文案，不是 reason。
 * - `INTERNAL`：后端**真会返**（各 service 的 `kerrors.New(500, "INTERNAL", ...)`），
 *   但它是裸字符串、没进任何 error_codes.go，所以扫不到。
 */
const FRONTEND_ONLY = [
  'unknown',
  'INTERNAL',
  'STORE_ORDERS_NOT_AVAILABLE',
  'STORE_HOMEPAGE_INVALID_CONFIG',
  'STORE_HOMEPAGE_INVALID_RESPONSE',
  'STORE_CATEGORY_INVALID_RESPONSE',
  'STORE_PRODUCT_INVALID_RESPONSE',
  'STORE_FAVORITES_UNAVAILABLE',
  'STORE_CHECKOUT_COUPONS_UNAVAILABLE',
]

// ── backend 解析 ────────────────────────────────────────────────────────────

// `const X = "..."`（块外单条声明，如 iam 的 VERIFY_CODE_ATTEMPTS_EXCEEDED）
// 与 `X = "..."`（const (...) 块内）两种写法都要认。
const CONST_LINE = /^\s*(?:const\s+)?([A-Z][A-Z0-9_]{2,})\s*=\s*"([A-Za-z][A-Za-z0-9_]*)"/

function walk(dir, match, out = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const e of entries) {
    const p = join(dir, e.name)
    if (e.isDirectory()) {
      if (e.name !== 'node_modules' && e.name !== '.git') walk(p, match, out)
    } else if (match(e.name)) {
      out.push(p)
    }
  }
  return out
}

/** 全仓 error_codes.go → { 常量名 → reason 值 } 与 所有 reason 值集合 */
function scanErrorCodes() {
  const byName = new Map()
  const values = new Set()
  for (const sub of ['api', 'app']) {
    for (const f of walk(join(BACKEND, sub), (n) => n === 'error_codes.go')) {
      for (const line of readFileSync(f, 'utf8').split('\n')) {
        const m = CONST_LINE.exec(line)
        if (!m) continue
        byName.set(m[1], m[2])
        values.add(m[2])
      }
    }
  }
  return { byName, values }
}

/** consumer-bff 自产码（其 api/v1/error_codes.go 的全部值） */
function consumerBffOwnValues() {
  const f = join(BACKEND, 'app/consumer-bff/api/v1/error_codes.go')
  const out = new Set()
  if (!existsSync(f)) return out
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const m = CONST_LINE.exec(line)
    if (m) out.add(m[2])
  }
  return out
}

/** consumer-bff 业务代码里点名引用的下游域 reason 常量 → 值 */
function consumerBffReferencedValues(byName) {
  const REF = /\b[a-z][a-z0-9]*v1\.([A-Z][A-Z0-9_]{2,})\b/g
  const out = new Set()
  const dir = join(BACKEND, 'app/consumer-bff/internal')
  for (const f of walk(dir, (n) => n.endsWith('.go'))) {
    const src = readFileSync(f, 'utf8')
    for (const m of src.matchAll(REF)) {
      const v = byName.get(m[1])
      if (v) out.add(v)
    }
  }
  return out
}

// ── 语言包 ──────────────────────────────────────────────────────────────────

const LOCALES = ['zh-CN', 'en-US']

function loadApiErrors(locale) {
  const f = join(ROOT, 'i18n/locales', `${locale}.json`)
  const json = JSON.parse(readFileSync(f, 'utf8'))
  if (!json.apiErrors || typeof json.apiErrors !== 'object') {
    throw new Error(`${locale}.json 里没有 apiErrors 段`)
  }
  return json.apiErrors
}

// ── 跑 ──────────────────────────────────────────────────────────────────────

const failures = []
const warnings = []
if (badOverride) warnings.push(`env BACKEND=${badOverride} 不是 backend 仓（缺 app/consumer-bff），已忽略`)

const packs = Object.fromEntries(LOCALES.map((l) => [l, loadApiErrors(l)]))

// 2. 两语言对齐
const [a, b] = LOCALES
const onlyA = Object.keys(packs[a]).filter((k) => !(k in packs[b]))
const onlyB = Object.keys(packs[b]).filter((k) => !(k in packs[a]))
if (onlyA.length) failures.push(`只有 ${a} 有、${b} 缺：${onlyA.join(', ')}`)
if (onlyB.length) failures.push(`只有 ${b} 有、${a} 缺：${onlyB.join(', ')}`)

// 3. 非空
for (const l of LOCALES) {
  const empty = Object.entries(packs[l])
    .filter(([, v]) => typeof v !== 'string' || v.trim() === '')
    .map(([k]) => k)
  if (empty.length) failures.push(`${l} 文案为空：${empty.join(', ')}`)
}

let required = new Set(BUBBLED_THROUGH)
if (BACKEND) {
  const { byName, values } = scanErrorCodes()
  for (const v of consumerBffOwnValues()) required.add(v)
  for (const v of consumerBffReferencedValues(byName)) required.add(v)

  // 4. key 必须是后端真实存在的 reason 值（软检查）
  for (const l of LOCALES) {
    const bogus = Object.keys(packs[l]).filter(
      (k) => !FRONTEND_ONLY.includes(k) && !values.has(k),
    )
    if (bogus.length) warnings.push(`${l} 这些 key 在 backend 找不到对应 reason：${bogus.join(', ')}`)
  }
} else {
  warnings.push(
    `未找到 backend 仓（试过：${CANDIDATES.join(' , ')}），` +
      '仅校验手工登记的冒泡码与两语言对齐；设 env BACKEND 指向 backend 目录可跑全量。',
  )
}

// 1. 必备集覆盖
for (const l of LOCALES) {
  const missing = [...required].filter((r) => !(r in packs[l])).sort()
  if (missing.length) failures.push(`${l} 缺这些 reason 的文案（${missing.length}）：\n    ${missing.join('\n    ')}`)
}

// ── 输出 ────────────────────────────────────────────────────────────────────

console.log(`backend: ${BACKEND ?? '(未找到)'}`)
console.log(`必备 reason: ${required.size}   语言包收录: ${Object.keys(packs[a]).length}（${a}）/ ${Object.keys(packs[b]).length}（${b}）`)
for (const w of warnings) console.log(`WARN  ${w}`)
if (failures.length) {
  for (const f of failures) console.error(`FAIL  ${f}`)
  process.exit(1)
}
console.log('OK    apiErrors 覆盖检查通过，零缺失')
