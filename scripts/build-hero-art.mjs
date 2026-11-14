#!/usr/bin/env node
/**
 * 商城模板（default）默认横幅插画：把 3dicons（CC0，https://3dicons.co）下载的 2400px 透明 PNG
 * 转成横幅用的 WebP，写到 public/templates/default/hero/。
 *
 * 用法：node scripts/build-hero-art.mjs <下载目录>
 * 源文件：在 3dicons 详情页选 color / dynamic / 2400x2400 → Download current 得到的
 *   3dicons-<name>-dynamic-color*.png（同名重复下载时浏览器会加「 (1)」，取最新一份）。
 *
 * 输出 800px：横幅里单件素材最大约 260px（CSS 像素），800 足够 2x～3x 屏清晰。
 */
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const NAMES = ['gift-box', 'credit-card', 'rocket', 'star']
const SIZE = 800
const OUT_DIR = new URL('../public/templates/default/hero/', import.meta.url)

const inputDir = process.argv[2]
if (!inputDir) {
  console.error('用法：node scripts/build-hero-art.mjs <下载目录>')
  process.exit(1)
}

const files = readdirSync(inputDir)
for (const name of NAMES) {
  const candidates = files
    .filter(f => f.startsWith(`3dicons-${name}-dynamic-color`) && f.endsWith('.png'))
    .map(f => join(inputDir, f))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
  const source = candidates[0]
  if (!source) {
    console.error(`缺少源文件：3dicons-${name}-dynamic-color*.png`)
    process.exit(1)
  }

  const meta = await sharp(source).metadata()
  if (meta.width < SIZE || !meta.hasAlpha) {
    console.error(`${source}：需要 ≥ ${SIZE}px 且带透明通道（实际 ${meta.width}px，alpha=${meta.hasAlpha}）`)
    process.exit(1)
  }

  const out = new URL(`${name}.webp`, OUT_DIR)
  const info = await sharp(source)
    .resize(SIZE, SIZE, { kernel: 'lanczos3' })
    .webp({ quality: 90, alphaQuality: 100, effort: 6 })
    .toFile(out.pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  console.log(`${name}.webp  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(1)}KB  ← ${source}`)
}
