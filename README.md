# FuloMax Consumer Dashboard

消费端（Nuxt 4 + Tailwind v4 + @nuxt/ui）。

## Setup

```bash
pnpm install
```

## Development

```bash
pnpm dev
```

本地 dev 默认启用 **mock 接口**（`app/mock/`），不依赖后端即可跑通首页、商品、下单、支付、
钱包、优惠券、售后、工单等全部流程。要连真实后端：

```bash
NUXT_PUBLIC_USE_MOCK=false \
NUXT_API_BASE_URL_SERVER=http://<bff-host>:8005 \
NUXT_DEV_CONSUMER_BFF_URL=http://<bff-host>:8005 \
pnpm dev
```

浏览器始终请求当前消费端 Host 下的 `/v1/consumer/*`，本地开发代理再转发到
`NUXT_DEV_CONSUMER_BFF_URL`；不要把 `NUXT_PUBLIC_API_BASE_URL` 指向 BFF 端口，否则请求
Host 会变成后端地址，商城域名/平台路径将无法解析。SSR 直连 BFF 时会显式保留原始页面
Host。

调试非默认端口但仍需模拟 `localhost:3000` 时，可临时设置
`NUXT_DEV_STOREFRONT_HOST=localhost:3000`；正常开发不要设置，让代理保留浏览器请求的 Host。

mock 账号：任意账号 + 任意 ≥6 位密码均可登录。

## Build

```bash
pnpm build
```

生产环境 mock 默认关闭（`NUXT_PUBLIC_USE_MOCK` 未设或为 `false`），API 地址留空 = 同源相对路径走网关，
见 `deploy/README.md`。

## 多商城入口

商城标识采用后端返回的域名展示值，不再选择商城名称翻译；内部 `store_id` 和
平台路径保持稳定。没有 Logo 时使用通用商城图标，不冒用平台品牌。页面标题及
页头、页脚以域名/商城编号展示，简介不参与消费端渲染。

商城可用语言统一来自总后台全球化配置，不按商城维护启用子集。商户只设置默认语言；消费者已有的有效语言选择优先保留，未选择时使用商城默认语言，其失效时回退平台默认语言。语言目录获取失败时展示错误，不用硬编码的语言列表伪装成功。

商城页脚的社交媒体与客服链接读取当前商城配置，不再使用平台固定账号。

生产自定义域名部署时，若 SSR 通过 `apiBaseUrlServer` 直连 BFF，须在 consumer-bff 的
`storefront.trusted_proxies` 中登记实际前端/反向代理地址或受控网段，才能接受 SSR 转发的
原始 Host。不得为省事信任所有来源；仅开放 443 或显示域名为 active 并不替代这项配置。

- `/s/{storeSlug}` 保留为可配置的调试入口，所有现有页面仍有同前缀别名。
  consumer-bff 的 `storefront.slug_debug_enabled` 默认 `false`；关闭时显示调试入口未开启，
  而不是回退到任意默认商城。普通绑定域名和正常 API 使用的内部 slug 不受影响。
- 自定义域名和开发绑定（如 `localhost:3001`）直接使用根路径。
- SSR 会把当前请求的原始 `Host` 作为可信代理头转给
  `GET /v1/consumer/store-context`；浏览器请求不能覆盖这些头。
- SSR 请求 Host 在 API composable 初始化时捕获，异步加载首页/商品时沿用当前请求的快照，
  不在异步回调中重新获取 Nuxt 上下文，也不跨请求共享商城 Host。
- Host 未绑定、商城关闭/停用或 Host 与路径 slug 冲突时均 fail-closed，不会回退到默认商城。
- 商城首页、分类、商品、搜索和下单要素统一走 `/v1/consumer/stores/{slug}/...`；
  首页的 `blocksJson` 会在前端边界严格解析并适配现有页面模型，非法配置不会回退全局首页。
- 商城结算预览、本单可用券、提交订单走 `/v1/consumer/stores/{slug}/checkout/preview`、
  `/checkout/coupons`、`/orders`（明细为 `storeProductId` + `storeSkuId`，提交带 `clientToken` 防重）；
  订单列表、详情、支付仍走 `/v1/consumer/orders...`，由 consumer-bff 按 Host / `X-Store-Slug` 限定本商城。
  售后（列表、详情、申请、凭证上传、会话）走 `/v1/consumer/after-sales...`，同样按当前商城限定，
  由本商城商户处理；消费端只展示「商家 / 商家客服」，不出现平台。
- 审核通过、授权和商城销售配置正常即可提交订单；不依赖已退场的平台启用／商城上架状态，
  不在下单时检查实时货源、库存或供应商覆盖。区服只校平台数据源启用项，真实供货交给后续履约机制；
  金额、币种、汇率快照、要素、用户归属、优惠券和幂等检查仍然生效。

### 开关 slug 调试入口

开关只有一个权威源：后端 consumer-bff 配置，不需要同时修改前端开关或重新构建前端。
本地 Go 服务使用 `backend/app/consumer-bff/configs/config.yaml`，
容器使用 `config.docker.yaml`，按原配置保留其它字段，只修改：

```yaml
storefront:
  slug_debug_enabled: true
  platform_hosts: ["localhost:3000"]
  platform_scheme: http
```

重启 consumer-bff 并刷新浏览器后，可用 `http://localhost:3000/s/<storeSlug>` 调试已发布商城。
关闭时改为 `false`。这不会放开草稿、停用商城或 Host/slug 冲突，也不会代替发布时的域名检查。
当前本地域名测试栈使用脚本生成的配置副本；修改后端源配置后，需要先 `local-store-domains.py down`
再 `up`，让副本重新生成，不要直接用普通重建覆盖测试挂载。Consul 覆盖项需同步核对。

## 后端错误码文案（apiErrors）

后端只返**稳定错误码 reason + metadata**，不返面向用户的自然语言（`message` 仅供日志排查）。
文案在 `i18n/locales/{zh-CN,en-US}.json` 的 `apiErrors.<REASON>` 段，映射只做一次——
在 `app/composables/useApi.ts` 的统一 catch 里：命中语言包用本地化文案，未登记的 reason
回落后端 `message`，压根没拿到响应才说「网络请求失败」。页面照旧读 `err.message` 即可，
需要按码分支的（如激活页区分 token 失效/过期）读 `err.reason` / `err.status` / `err.metadata`。

**新增/修改后端 reason 后必须补两个语言包**，用这个检查兜住：

```bash
pnpm check:api-errors                  # 默认读 ~/project/fulomax/backend
BACKEND=/path/to/backend pnpm check:api-errors   # 后端在别处（如功能分支 worktree）
```

它从 backend 仓推导「消费端会碰到的 reason」（consumer-bff 自产码 + 其代码与测试里点名的
下游域码），核对两个语言包都有非空文案、且 key 两边对齐。缺一个就 exit 1。

## 目录

- `app/assets/css/main.css` — 设计令牌与组件基类（`btn` / `card` / `field` / `chip` / `tabs` / `badge` / `menu-item` …）。
  近黑底色 `#070708`，冷灰中性层 `n2…n72`，唯一强调色为品牌黄 `accent`。
- `app/layouts/default.vue` — 固定 64px 顶栏 + 左侧 232px 菜单（可折叠 / 移动端抽屉）+ 内容容器 + 页脚 + 移动端底栏。
- `app/components/` — `AppHeader` / `AppSidebar` / `SidebarItem` / `AppFooter` / `MobileNav` / `PageHeader` /
  `SectionHeading` / `ProductCard` / `FaqAccordion` / `SearchDropdown` / `RegionLangModal` / `ServiceModal`。
- `app/mock/` — `data.ts` 静态种子数据（商品 / 分类 / banner / 地区 / 支付方式 / FAQ），`index.ts` 路由分发与内存态（订单 / 钱包 / 券 / 工单）。
- `app/composables/useApi.ts` — 请求封装；`runtimeConfig.public.useMock` 为真时转发到 mock。
