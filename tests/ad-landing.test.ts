import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { adLandingTarget } from '../app/utils/ad-landing.ts'

test('short link landing keeps ad click ids and uses the link UTM', () => {
  const r = adLandingTarget(
    { landingPath: '/products?cat=1', utmSource: 'facebook', utmMedium: 'cpc', utmCampaign: 'double11' },
    { fbclid: 'IwAR_x', gclid: 'g1', utm_source: 'spoofed', utm_term: 'kw', empty: '', list: ['a'] },
  )
  assert.equal(r.path, '/products')
  assert.deepEqual(r.query, { fbclid: 'IwAR_x', gclid: 'g1', utm_source: 'facebook', utm_medium: 'cpc', utm_campaign: 'double11', cat: '1' })
})

test('short link landing defaults to the store home', () => {
  assert.deepEqual(adLandingTarget({}, {}), { path: '/', query: {} })
})

test('meta pixel stub disables automatic history PageView', () => {
  const source = readFileSync(new URL('../app/composables/useAdTracking.ts', import.meta.url), 'utf8')
  const stub = source.slice(source.indexOf('function installFacebook'), source.indexOf('injectScript(\'https://connect.facebook.net'))
  assert.match(stub, /disablePushState\s*=\s*true/)
})
