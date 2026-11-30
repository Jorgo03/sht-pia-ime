// The old website (the Expo app's web build, parked since DECISIONS.md W10)
// sends every visitor to the new website (website/), on the matching page
// (owner, 2026-12-01: "change that web because that was the old one").
//
// app/+html.tsx inlines OLD_WEB_REDIRECT_SOURCE, a fixed piece of browser code
// (fixed text, because production builds minify and rename functions, so a
// function's own source cannot be pasted into a page).
// tests/oldWebRedirect.test.mjs runs that text and checks it gives the same
// answers as newSiteUrl() below. Not run when:
//   - EXPO_PUBLIC_OLD_WEB_REDIRECT is "false" (the e2e suite for this build);
//   - the page is the phone app's sign-in relay (/auth/...), which must hand
//     its code back to the phone, not to another site;
//   - the old build is already on the new site's address (no loop).

/** The new-website address for this old-website location, or null to stay. */
export function newSiteUrl(target, href) {
  const RENAMED = { '/explore': '/search', '/profile': '/account' };
  let base;
  let here;
  try {
    base = new URL(target);
    here = new URL(href);
  } catch {
    return null;
  }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') return null;
  if (base.origin === here.origin) return null;
  const path = here.pathname.replace(/\/+$/, '') || '/';
  if (path.indexOf('/auth/') === 0 || path === '/auth') return null;
  const renamed = Object.prototype.hasOwnProperty.call(RENAMED, path) ? RENAMED[path] : path;
  return base.origin + renamed + here.search + here.hash;
}

// The same rules as newSiteUrl, as browser code. __TARGET__ is replaced with
// the JSON-encoded site address.
const OLD_WEB_REDIRECT_SOURCE = `(function () {
  var RENAMED = { '/explore': '/search', '/profile': '/account' };
  try {
    var base = new URL(__TARGET__);
    var here = new URL(window.location.href);
    if (base.protocol !== 'https:' && base.protocol !== 'http:') return;
    if (base.origin === here.origin) return;
    var path = here.pathname.replace(/\\/+$/, '') || '/';
    if (path.indexOf('/auth/') === 0 || path === '/auth') return;
    var renamed = Object.prototype.hasOwnProperty.call(RENAMED, path) ? RENAMED[path] : path;
    window.location.replace(base.origin + renamed + here.search + here.hash);
  } catch (e) {}
})();`;

// JSON for inside a <script>: "<" escaped so no value can close the tag.
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** The inline script for app/+html.tsx; empty when the redirect is off. */
export function oldWebRedirectScript(target, enabled) {
  if (!enabled || !target) return '';
  return OLD_WEB_REDIRECT_SOURCE.replace('__TARGET__', scriptJson(target));
}
