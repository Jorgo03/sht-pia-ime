// The website's crash reporter: the shared rules in src/lib/errorReport.js
// (redaction, rate limit, insert-only client_errors table), bound to the
// website's Supabase client. Before this file the live site sent no crash
// reports at all (AUDIT.md Pass 44).
//
// Off in development, when EXPO_PUBLIC_ERROR_REPORTING / VITE_ERROR_REPORTING
// is "false", and on any host that is not the real site (localhost, private
// addresses, Vercel previews; only the EXPO_PUBLIC_SITE_URL host when it is
// set), so local builds and e2e runs never write to production (P1-04).
import { createReporter, reportsFromHost } from '../../../src/lib/errorReport.js'
import { supabase } from './supabase'

const env = import.meta.env
const switchedOff = env.VITE_ERROR_REPORTING === 'false' || env.EXPO_PUBLIC_ERROR_REPORTING === 'false'

export const reportError = createReporter({
  client: supabase,
  platform: 'web',
  appVersion: env.VITE_APP_VERSION ?? null,
  enabled:
    !env.DEV &&
    !switchedOff &&
    typeof window !== 'undefined' &&
    reportsFromHost(window.location.hostname, env.EXPO_PUBLIC_SITE_URL),
})

let installed = false

/** Uncaught errors and unhandled promise rejections, page-wide. */
export function installGlobalErrorReporting() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('error', (event) => {
    reportError('uncaught', event.error ?? event.message, window.location.pathname)
  })
  window.addEventListener('unhandledrejection', (event) => {
    reportError('unhandled_rejection', event.reason, window.location.pathname)
  })
}
