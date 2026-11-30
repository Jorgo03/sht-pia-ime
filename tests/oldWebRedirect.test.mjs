import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import { newSiteUrl, oldWebRedirectScript } from '../lib/old-web-redirect.js'

// The old website (the Expo app's web build) sends visitors to the new
// website (website/) on the matching page (owner, 2026-12-01).

const NEW = 'https://real-estate-app-hazel-seven.vercel.app'

test('pages map to the same or the renamed page on the new website', () => {
  assert.equal(newSiteUrl(NEW, 'https://old.example/'), `${NEW}/`)
  assert.equal(newSiteUrl(NEW, 'https://old.example/explore?type=villa'), `${NEW}/search?type=villa`)
  assert.equal(newSiteUrl(NEW, 'https://old.example/profile'), `${NEW}/account`)
  assert.equal(newSiteUrl(NEW, 'https://old.example/property/abc#photos'), `${NEW}/property/abc#photos`)
  assert.equal(newSiteUrl(NEW, 'https://old.example/favorites/'), `${NEW}/favorites`)
})

test('the phone sign-in relay and the new site itself never redirect', () => {
  assert.equal(newSiteUrl(NEW, 'https://old.example/auth/callback?code=x&rt=exp://1'), null)
  assert.equal(newSiteUrl(NEW, `${NEW}/search`), null)
  assert.equal(newSiteUrl('javascript:alert(1)', 'https://old.example/'), null)
  assert.equal(newSiteUrl('not a url', 'https://old.example/'), null)
})

test('the inline script redirects in a browser-like context, and is empty when off', () => {
  assert.equal(oldWebRedirectScript(NEW, false), '')
  assert.equal(oldWebRedirectScript('', true), '')
  let replaced = null
  const window = { location: { href: 'http://localhost:5191/explore?x=1', replace: (u) => { replaced = u } } }
  vm.runInNewContext(oldWebRedirectScript(NEW, true), { window, URL })
  assert.equal(replaced, `${NEW}/search?x=1`)
})

test('the browser script gives the same answer as newSiteUrl for every case', () => {
  const run = (href) => {
    let replaced = null
    const window = { location: { href, replace: (u) => { replaced = u } } }
    vm.runInNewContext(oldWebRedirectScript(NEW, true), { window, URL })
    return replaced
  }
  for (const href of ['https://old.example/', 'https://old.example/explore?a=1#b', 'https://old.example/profile/', 'https://old.example/agent/x',
    'https://old.example/auth/callback?code=1', `${NEW}/search`]) {
    assert.equal(run(href), newSiteUrl(NEW, href), href)
  }
})

test('no site address can close the script tag', () => {
  const script = oldWebRedirectScript('https://x.example/</script><script>alert(1)</script>', true)
  assert.ok(!script.includes('</script>'))
})

test('the old build HTML runs the redirect after the sign-in relay', () => {
  const html = fs.readFileSync(new URL('../app/+html.tsx', import.meta.url), 'utf8')
  const relay = html.indexOf('__html: OAUTH_RELAY')
  const redirect = html.indexOf('__html: OLD_WEB_REDIRECT')
  assert.ok(relay > 0 && redirect > relay, 'redirect script must come after the relay')
})
