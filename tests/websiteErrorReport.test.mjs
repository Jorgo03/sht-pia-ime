import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// AUDIT.md Pass 44: the live website (website/) sent no crash reports at all.
// It now uses the shared reporter, guarded like the app's (never in
// development, never from a local build or a preview).

const read = (p) => fs.readFileSync(new URL(`../website/src/${p}`, import.meta.url), 'utf8')

test('the website reporter uses the shared rules and the host guard', () => {
  const src = read('lib/reportError.js')
  assert.match(src, /createReporter/)
  assert.match(src, /reportsFromHost\(window\.location\.hostname/)
  assert.match(src, /!env\.DEV/)
  assert.match(src, /platform: 'web'/)
})

test('uncaught errors are reported from the first page load', () => {
  assert.match(read('main.jsx'), /installGlobalErrorReporting\(\)/)
})

test('a page that crashes while drawing is reported, a stale page file is not', () => {
  const src = read('components/ErrorBoundary.jsx')
  assert.match(src, /componentDidCatch\(error\)/)
  assert.match(src, /if \(!isChunkError\(error\)\) reportError\('render'/)
})
