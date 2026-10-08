import assert from 'node:assert/strict'
import test from 'node:test'

import { selectStoreLanguage } from '../app/utils/regionDetect.ts'

const platformLanguages = [
  { code: 'zh-CN', name: '简体中文', flag: 'CN', isDefault: true },
  { code: 'en-US', name: 'English', flag: 'US' },
  { code: 'fr-FR', name: 'Français', flag: 'FR' },
]

test('store default never restricts the platform language catalog or valid user choice', () => {
  assert.deepEqual(
    selectStoreLanguage(platformLanguages, 'zh-CN', 'fr-FR'),
    {
      languages: platformLanguages,
      language: 'fr-FR',
    },
  )
})

test('first visit uses the store default', () => {
  const result = selectStoreLanguage(
    platformLanguages,
    'en-US',
    '',
  )
  assert.deepEqual(result.languages, platformLanguages)
  assert.equal(result.language, 'en-US')
})

test('disabled user and store languages fall back to the configured platform default', () => {
  const result = selectStoreLanguage(
    platformLanguages.slice(0, 2),
    'fr-FR',
    'fr-FR',
  )
  assert.deepEqual(result.languages, platformLanguages.slice(0, 2))
  assert.equal(result.language, 'zh-CN')
})

test('missing platform languages do not invent a locale', () => {
  assert.deepEqual(selectStoreLanguage([], 'en-US', 'en-US'), { languages: [], language: '' })
})

test('newly enabled platform language is available without editing any store', () => {
  const before = selectStoreLanguage(platformLanguages.slice(0, 2), 'en-US', 'en-US')
  const after = selectStoreLanguage(platformLanguages, 'en-US', 'en-US')
  assert.equal(before.languages.length, 2)
  assert.equal(after.languages.length, 3)
})

test('platform locale variants remain distinct and a non-English store default is respected', () => {
  const catalog = [
    { code: 'en-US', name: 'English', flag: 'US', isDefault: true },
    { code: 'en-GB', name: 'English UK', flag: 'GB' },
    { code: 'ms-MY', name: 'Malay', flag: 'MY' },
  ]
  assert.equal(selectStoreLanguage(catalog, 'ms-MY', '').language, 'ms-MY')
  assert.equal(selectStoreLanguage(catalog, 'ms-MY', 'EN-gb').language, 'en-GB')
})
