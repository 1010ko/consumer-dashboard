/**
 * 商城模板（default）的强调色：跟随商户 branding.primaryColor，没配（或格式不对）时用橙色兜底。
 *
 * 浅色底上强调色既当底色（按钮、角标）又当文字色（链接、选中态），所以分两套：
 * - brand：商户原色，只给实心按钮用，上面的文字按对比度选白或深色；
 * - accent：原色太浅（对白底对比度 < 3）时逐步压暗，保证当文字/描边用时看得清。
 */
export const MARKET_FALLBACK_ACCENT = '#ea580c'

const INK = '#16181d'

type RGB = [number, number, number]

const WHITE: RGB = [255, 255, 255]
const BLACK: RGB = [0, 0, 0]

function parseHex(input?: string): RGB | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((input || '').trim())
  if (!match) return null
  const hex = match[1]!.length === 3 ? [...match[1]!].map(c => c + c).join('') : match[1]!
  return [0, 2, 4].map(i => Number.parseInt(hex.slice(i, i + 2), 16)) as RGB
}

const toHex = (c: RGB) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`

const mix = (c: RGB, target: RGB, weight: number) => c.map((v, i) => v + (target[i]! - v) * weight) as RGB

function luminance(c: RGB): number {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as RGB
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  return contrast(parseHex(a)!, parseHex(b)!)
}

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** 色块上的文字：白字够 3:1 就用白（品牌按钮的惯例），否则用深色 */
const onColor = (c: RGB) => (contrast(c, WHITE) >= 3 ? '#ffffff' : INK)

function rotateHue([r, g, b]: RGB, degrees: number): RGB {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [r, g, b]
  const s = d / (1 - Math.abs(2 * l - 1))
  let h = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
  h = (((h * 60 + degrees) % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r1, g1, b1] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255]
}

/**
 * 渐变副色：主色色相偏移 24°，往「让按钮文字更清楚」的方向偏（白字往暗处、深字往亮处），
 * 仍不够清楚时再压暗/提亮，保证整条渐变上的文字都读得清。
 */
function gradientPartner(brand: RGB): RGB {
  const whiteText = onColor(brand) === '#ffffff'
  const textColor = whiteText ? WHITE : parseHex(INK)!
  const [a, b] = [rotateHue(brand, 24), rotateHue(brand, -24)]
  let partner = contrast(a, textColor) >= contrast(b, textColor) ? a : b
  const target = whiteText ? 3 : 4.5
  for (let weight = 0.1; contrast(partner, textColor) < target && weight <= 0.7; weight += 0.1) {
    partner = mix(partner, whiteText ? BLACK : WHITE, 0.1)
  }
  return partner
}

/** 无图兜底色块的色调（对应 default.css 的 .mk-fallback--0..5），同名商品始终同色 */
export function fallbackTone(name: string): number {
  // FNV-1a：乘 31 的简单哈希对 6 取余时退化成字符码之和（31 ≡ 1 mod 6），相近的名字会扎堆同色
  let hash = 0x811C9DC5
  for (const ch of name) {
    hash ^= ch.codePointAt(0)!
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash % 6
}

export function marketAccentVars(primary?: string): Record<string, string> {
  const brand = parseHex(primary) ?? parseHex(MARKET_FALLBACK_ACCENT)!
  let accent = brand
  for (let weight = 0.1; contrast(accent, WHITE) < 3 && weight <= 0.7; weight += 0.1) {
    accent = mix(brand, BLACK, weight)
  }
  const rgb = accent.map(Math.round).join(' ')
  const partner = gradientPartner(brand)
  const brandRgb = brand.map(Math.round).join(' ')
  const partnerRgb = partner.map(Math.round).join(' ')

  return {
    '--color-accent': toHex(accent),
    '--color-accent-hover': toHex(mix(accent, BLACK, 0.1)),
    '--color-accent-pressed': toHex(mix(accent, BLACK, 0.2)),
    '--color-accent-16': `rgb(${rgb} / 0.16)`,
    '--color-accent-32': `rgb(${rgb} / 0.32)`,
    '--color-accent-56': `rgb(${rgb} / 0.56)`,
    // ink = 强调色底上的内容色（default 视图里 bg-accent 配 text-ink）
    '--color-ink': onColor(accent),
    '--mk-brand': toHex(brand),
    '--mk-brand-hover': toHex(mix(brand, BLACK, 0.08)),
    '--mk-brand-pressed': toHex(mix(brand, BLACK, 0.16)),
    '--mk-on-brand': onColor(brand),
    '--mk-brand-2': toHex(partner),
    '--mk-grad': `linear-gradient(120deg, ${toHex(brand)} 0%, ${toHex(partner)} 100%)`,
    '--mk-grad-hover': `linear-gradient(120deg, ${toHex(mix(brand, BLACK, 0.08))} 0%, ${toHex(mix(partner, BLACK, 0.08))} 100%)`,
    // 浅色渐变底：页面顶部柔光、卡片点缀
    '--mk-grad-soft': `linear-gradient(120deg, rgb(${brandRgb} / 0.12) 0%, rgb(${partnerRgb} / 0.08) 100%)`,
    '--mk-glow': `rgb(${brandRgb} / 0.14)`,
  }
}
