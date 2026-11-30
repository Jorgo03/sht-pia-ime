import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { oldWebRedirectScript } from '@/lib/old-web-redirect';

// The HTML around every page of the website (the app's web build). Web only:
// expo-router uses it at export time and native builds never see it.
//
// Kept from the Vite site's index.html, which this build replaces:
// - lang, theme colour, icons and the site-wide link-preview tags (each page
//   then sets its own title and description; see components/web/page-head);
// - the mobile OAuth relay below, which must run before the app's script.
//
// Since SDK 58 the renderer hands the app's scripts, styles and page-level
// head tags to this component (useServerDocumentContext) instead of pasting
// them into the HTML afterwards. Leaving out headNodes/bodyNodes ships a page
// with no app script: it renders but never starts.

// Mobile OAuth relay (same rules as the Vite site's index.html and
// AuthCallback.jsx). Expo Go's exp:// callback cannot be allow-listed in
// Supabase, so the app sends ?rt=<its own address> through this site's
// /auth/callback and this hands the result straight back. It runs before the
// bundle because the Supabase client reads ?code= as soon as it is created,
// and that code belongs to the phone. Only the app's own schemes are allowed:
// forwarding to http(s) would be an open redirect that leaks the code.
const OAUTH_RELAY = `(function () {
  // Same rules as src/lib/oauthRelay.js (tests/oauthRelay.test.mjs keeps them equal).
  function isAppCallback(u) {
    if (!u || u.username || u.password) return false;
    if (u.protocol === 'shtepia-ime:') return u.hostname === 'auth' && u.pathname === '/callback';
    if ((u.protocol !== 'exp:' && u.protocol !== 'exps:') || u.pathname !== '/--/auth/callback') return false;
    var h = u.hostname;
    if (!u.port && /^c-jorgo03-[a-z0-9]+-[a-z0-9]+\\.on\\.expo\\.app$/.test(h)) return true;
    if (u.protocol !== 'exp:') return false;
    if (h === 'localhost' || h === '[::1]') return true;
    var m = /^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$/.exec(h);
    if (!m) return false;
    var p = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    for (var i = 0; i < 4; i++) if (p[i] > 255) return false;
    return p[0] === 10 || p[0] === 127 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168);
  }
  try {
    var params = new URLSearchParams(window.location.search);
    var target = params.get('rt');
    if (!target) return;
    var parsed = new URL(target);
    if (!isAppCallback(parsed)) return;
    params.delete('rt');
    params.forEach(function (value, key) { parsed.searchParams.set(key, value); });
    if (window.location.hash && window.location.hash.length > 1) parsed.hash = window.location.hash;
    var relay = parsed.toString();
    // Keep the code for the callback page's button, out of the address the
    // Supabase client reads. Android's Chrome blocks a scripted jump to an
    // app scheme without a tap (and the attempt stopped the page loading),
    // so there the page shows the button instead.
    window.__FHO_RELAY_TARGET__ = relay;
    history.replaceState(null, '', window.location.pathname);
    if (!/Android/i.test(navigator.userAgent)) window.location.replace(relay);
  } catch (e) {
    /* fall through: app/auth/callback.tsx shows a tappable link */
  }
})();`;

// Page background before the app paints, in both themes, so there is no
// white flash; and the dynamic viewport height, so mobile browsers' address
// bars do not cut off the tab bar (100vh is taller than the visible area).
const BASE_CSS = `
html, body, #root { height: 100%; }
body { background-color: #f1ede6; overscroll-behavior-y: none; }
@media (prefers-color-scheme: dark) { body { background-color: #0e0b09; } }
@supports (height: 100dvh) { html, body, #root { height: 100dvh; } }
/* A browser text field keeps a built-in minimum width (about 20 characters),
   so two fields sharing a row (price min/max, price/bedrooms) could not
   shrink and ran off the edge on 320–375px phones. Fields take the width
   their layout gives them. */
input, textarea, select { min-width: 0; }
`;

// Link previews need an absolute image URL; the site address is set per
// deployment (EXPO_PUBLIC_SITE_URL). Without it the tag is left out rather
// than pointing at a relative path crawlers cannot use.
const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');

// This build is the OLD website; the live one is website/ (DECISIONS.md W10).
// Anyone who still opens it is sent to the same page there (lib/old-web-redirect.js).
// Its own e2e suite sets EXPO_PUBLIC_OLD_WEB_REDIRECT=false to keep testing it.
const OLD_WEB_REDIRECT = oldWebRedirectScript(
  SITE_URL || 'https://real-estate-app-hazel-seven.vercel.app',
  process.env.EXPO_PUBLIC_OLD_WEB_REDIRECT !== 'false',
);

export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, headNodes, bodyAttributes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="sq" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#ff7d1a" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Shtëpia.ime" />
        <meta property="og:locale" content="sq_AL" />
        {SITE_URL.startsWith('https://') ? (
          <>
            <meta property="og:image" content={`${SITE_URL}/og-image.png`} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
          </>
        ) : null}
        <meta name="twitter:card" content="summary_large_image" />
        <script dangerouslySetInnerHTML={{ __html: OAUTH_RELAY }} />
        {OLD_WEB_REDIRECT ? <script dangerouslySetInnerHTML={{ __html: OLD_WEB_REDIRECT }} /> : null}
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: BASE_CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
