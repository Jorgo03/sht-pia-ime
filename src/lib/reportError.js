// The website's crash reporter (docs/LAUNCH_TASKS.md F11): the shared rules
// in errorReport.js, bound to this app's Supabase client. Off in development
// (import.meta.env.DEV) and when VITE_ERROR_REPORTING=false.
import { supabase } from './supabase'
import { createReporter, reportsFromHost } from './errorReport'

export const reportError = createReporter({
  client: supabase,
  platform: 'web',
  appVersion: import.meta.env.VITE_APP_VERSION ?? null,
  // Never from a local build or a Vercel preview (AUDIT.md Pass 43, P1-04).
  // VITE_ERROR_REPORTING=always is the e2e build's opt-in (its fake backend
  // runs on localhost); never set it for a real deploy.
  enabled:
    import.meta.env.VITE_ERROR_REPORTING === 'always' ||
    (!import.meta.env.DEV &&
    import.meta.env.VITE_ERROR_REPORTING !== 'false' &&
    typeof window !== 'undefined' &&
    reportsFromHost(window.location.hostname, '')),
})

/** Uncaught errors and unhandled promise rejections, page-wide. */
export function installGlobalErrorReporting() {
  window.addEventListener('error', (event) => {
    reportError('uncaught', event.error ?? event.message, window.location.pathname)
  })
  window.addEventListener('unhandledrejection', (event) => {
    reportError('unhandled_rejection', event.reason, window.location.pathname)
  })
}
