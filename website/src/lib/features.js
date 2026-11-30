// Website switches for whole features. The phone app keeps its own switch
// (constants/features.ts); the owner turned these on for the website on
// 2026-11-26.

/** The AI assistant page, its Home and Search entries and "Ask about this home". */
export const AI_CHAT_ENABLED = true

/** Buying a plan stays off until the payment backend is live (DECISIONS.md M1). */
export const CHECKOUT_ENABLED = import.meta.env.EXPO_PUBLIC_CHECKOUT_ENABLED === 'true'

/**
 * "Sign in with an email code" needs an email provider: until one is connected
 * in Supabase (docs/ACCOUNT_AND_RELEASE_HANDOFF.md, SMTP row), the built-in
 * sender refuses every address outside the project team, so the button could
 * only fail. Set EXPO_PUBLIC_EMAIL_SENDING_ENABLED=true in Vercel once a
 * stranger receives a code.
 */
export const EMAIL_SENDING_ENABLED = import.meta.env.EXPO_PUBLIC_EMAIL_SENDING_ENABLED === 'true'

/**
 * Google Maps for the website's maps (listing page, search map, pin picker).
 * Set EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY in Vercel: a browser key restricted to
 * the site's addresses and the Maps JavaScript API. Unset: the maps stay on
 * OpenStreetMap (Leaflet), so a missing key never leaves a blank map.
 */
export const GOOGLE_MAPS_KEY = (import.meta.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY ?? '').trim()
/** Markers need a map ID; Google's demo ID works until the owner makes one. */
export const GOOGLE_MAP_ID = (import.meta.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID ?? '').trim() || 'DEMO_MAP_ID'
