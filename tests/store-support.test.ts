import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { computed, ref } from 'vue'

test('store support shows only configured channels/hours and follows the current store', () => {
  const store = ref<{ customerServiceEmail?: string; customerServiceHours?: string; socialLinks?: Record<string, string> }>({})
  const source = stripTypeScriptTypes(
    readFileSync(new URL('../app/composables/useStoreSupport.ts', import.meta.url), 'utf8')
      .replace('export function useStoreSupport', 'function useStoreSupport'),
  ) + '\nuseStoreSupport()'
  const support = runInNewContext(source, {
    computed,
    useI18n: () => ({ t: (key: string) => key }),
    useStoreContext: () => ({ store }),
  })
  assert.equal(support.channels.value.length, 0)
  assert.equal(support.hours.value, '')
  store.value = {
    customerServiceEmail: 'help@example.test',
    customerServiceHours: 'Mon-Fri 09:00-18:00 UTC+8',
    socialLinks: { telegram: 'https://t.me/shop', website: 'https://shop.example.test', invalid: 'javascript:alert(1)' },
  }
  assert.equal(support.channels.value.length, 3)
  assert.equal(support.channels.value[0].href, 'mailto:help@example.test')
  assert.equal(support.hours.value, 'Mon-Fri 09:00-18:00 UTC+8')
  store.value = {}
  assert.equal(support.channels.value.length, 0)
  assert.equal(support.hours.value, '')
})

test('support surfaces link the help center without fake availability or FAQ fallbacks', () => {
  for (const file of ['app/components/ServiceModal.vue', 'app/templates/default/views/CustomerServiceView.vue']) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(source, /storeContext\.path\('\/help'\)/)
    assert.doesNotMatch(source, /serviceHoursVal|support@giftumo\.com/)
  }
  const vm = readFileSync(new URL('../app/composables/useCustomerServicePage.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(vm, /faq1Q|faq2Q|fetchFaqs|support@giftumo/)
})

test('help navigation in both storefront templates targets the independent help route', () => {
  for (const file of [
    'app/components/AppSidebar.vue',
    'app/templates/arcade/components/ArcadeDrawer.vue',
    'app/templates/default/views/ProfileView.vue',
    'app/templates/default/views/HomeView.vue',
  ]) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
    assert.match(source, /storeContext\.path\('\/help'\)/)
  }
})
