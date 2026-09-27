import assert from 'node:assert/strict'
import test from 'node:test'

import { scopeLanguagesToStore } from '../app/utils/regionDetect.ts'

const platformLanguages = [
  { code: 'zh-CN', name: '简体中文', flag: 'CN', isDefault: true },
  { code: 'en-US', name: 'English', flag: 'US' },
  { code: 'fr-FR', name: 'Français', flag: 'FR' },
]

test('store language scope preserves a current language allowed by the store', () => {
  assert.deepEqual(
    scopeLanguagesToStore(platformLanguages, ['zh-CN', 'en-US'], 'zh-CN', 'en-US'),
    {
      languages: platformLanguages.slice(0, 2),
      language: 'en-US',
    },
  )
})

test('store language scope falls back to the store default', () => {
  const result = scopeLanguagesToStore(
    platformLanguages,
    ['zh-CN', 'en-US'],
    'en-US',
    'fr-FR',
  )
  assert.deepEqual(result.languages, platformLanguages.slice(0, 2))
  assert.equal(result.language, 'en-US')
})

test('store language scope cannot re-enable a platform-disabled language', () => {
  const result = scopeLanguagesToStore(
    platformLanguages.slice(0, 2),
    ['en-US', 'fr-FR'],
    'fr-FR',
    'fr-FR',
  )
  assert.deepEqual(result.languages, [platformLanguages[1]])
  assert.equal(result.language, 'en-US')
})
