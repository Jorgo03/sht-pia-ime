import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reportsFromHost } from '../src/lib/errorReport.js'

// AUDIT.md Pass 43, P1-04: production builds of the website sent crash reports
// to the production client_errors table from wherever they ran: 2/3 of 314
// reports in 14 days came from a local export (localhost:5190), the rest from a
// Vercel preview. Only the real site may report.

test('local and private addresses never report', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0', 'app.localhost', 'mac.local', 'shtepia.test', '192.168.1.20', '10.0.0.5', '172.16.4.2', '']) {
    assert.equal(reportsFromHost(host, ''), false, host)
  }
})

test('Vercel preview deployments never report', () => {
  for (const host of ['real-estate-7puqin710-my-self-f307.vercel.app', 'real-estate-app-git-web-parity-my-self-f307.vercel.app']) {
    assert.equal(reportsFromHost(host, ''), false, host)
  }
})

test('the production site reports', () => {
  assert.equal(reportsFromHost('real-estate-app-hazel-seven.vercel.app', ''), true)
  assert.equal(reportsFromHost('shtepia.al', ''), true)
})

test('with a site address configured, only that host reports', () => {
  assert.equal(reportsFromHost('shtepia.al', 'https://shtepia.al'), true)
  assert.equal(reportsFromHost('www.shtepia.al', 'https://shtepia.al/'), true)
  assert.equal(reportsFromHost('real-estate-app-hazel-seven.vercel.app', 'https://shtepia.al'), false)
  assert.equal(reportsFromHost('localhost', 'https://shtepia.al'), false)
  // A broken setting falls back to the host rules above.
  assert.equal(reportsFromHost('real-estate-app-hazel-seven.vercel.app', 'not a url'), true)
})
