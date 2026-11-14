import assert from 'node:assert/strict'
import test from 'node:test'

import { contrastRatio, fallbackTone, MARKET_FALLBACK_ACCENT, marketAccentVars } from '../app/templates/default/theme.ts'

test('market theme: fallback tone is stable per name and within 0..5', () => {
  const names = ['Google Play 15 美元礼品卡', '游戏点券 100 点', 'Netflix 一个月会员', 'Steam 10 美元礼品卡', '']
  for (const name of names) {
    const tone = fallbackTone(name)
    assert.ok(Number.isInteger(tone) && tone >= 0 && tone <= 5)
    assert.equal(fallbackTone(name), tone)
  }
})

test('market theme: fallback tones spread across similar product names', () => {
  const names = ['Google Play USD 15 Gift Card', 'Game Credits 100', 'Netflix One-Month Membership', 'Steam USD 10 Gift Card']
  assert.ok(new Set(names.map(fallbackTone)).size >= 3)
})

test('market theme: dark primary is used as-is with white text', () => {
  const vars = marketAccentVars('#2563eb')
  assert.equal(vars['--color-accent'], '#2563eb')
  assert.equal(vars['--mk-brand'], '#2563eb')
  assert.equal(vars['--mk-on-brand'], '#ffffff')
  assert.equal(vars['--color-ink'], '#ffffff')
  assert.equal(vars['--color-accent-16'], 'rgb(37 99 235 / 0.16)')
})

test('market theme: light primary keeps brand for buttons but darkens accent until readable on white', () => {
  const vars = marketAccentVars('#f5e44a')
  assert.equal(vars['--mk-brand'], '#f5e44a')
  assert.equal(vars['--mk-on-brand'], '#16181d')
  assert.notEqual(vars['--color-accent'], '#f5e44a')
  assert.ok(contrastRatio(vars['--color-accent']!, '#ffffff') >= 3)
})

test('market theme: gradient partner keeps button text readable across the whole gradient', () => {
  for (const primary of ['#ea580c', '#2563eb', '#16a34a', '#7c3aed', '#f5e44a', '#22d3ee']) {
    const vars = marketAccentVars(primary)
    const partner = vars['--mk-brand-2']!
    assert.notEqual(partner, vars['--mk-brand'])
    const text = vars['--mk-on-brand']!
    const min = text === '#ffffff' ? 3 : 4.5
    assert.ok(contrastRatio(partner, text) >= min, `${primary} → ${partner} vs ${text}`)
    assert.ok(vars['--mk-grad']!.includes(partner))
  }
})

test('market theme: missing or malformed primary falls back to orange', () => {
  assert.equal(marketAccentVars()['--mk-brand'], MARKET_FALLBACK_ACCENT)
  assert.equal(marketAccentVars('red')['--mk-brand'], MARKET_FALLBACK_ACCENT)
  assert.equal(marketAccentVars('#abc')['--mk-brand'], '#aabbcc')
})
