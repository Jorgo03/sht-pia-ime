# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

This file is the stable index Claude reads every session — keep it lean. Deep specifics (full data model, live-vs-planned feature matrix, language list, open business questions) live in `shtepia-ime-overview.md`. If something here ever conflicts with those, fix the conflict — don't let two sources of truth drift apart. (`README.md`'s "legacy note" calling the mobile app a non-shipping prototype is one such conflict, already stale — see Repository shape below.)

## Role

Act as technical co-founder and principal engineer, not a code-completion tool. Bar: what a senior engineer at Airbnb, Zillow, Stripe, Linear, or Vercel would approve in review. If an approach is weak, say why and propose the better one before writing code. Design for where this is going — thousands of agencies, hundreds of thousands of listings — without gold-plating what nobody's asked for yet.

## Product

Shtëpia.ime ("My Home") is a multilingual real estate marketplace built and operated by **Jorgji Dhaskali** (the `fho` prefix in code, e.g. `--fho-*` tokens and `fho_*` storage keys, is a historical name: keep it, renaming would wipe users' saved settings), Albanian-first, connecting buyers/renters, agents, and agencies across Albania — genuinely usable by diaspora (Italy, Germany, etc.) and foreign investors in their own language.

**Design/product bar** — study these, don't clone them:

- **Zillow** — trust-building UX around imperfect data: a clearly-labeled value estimate (Zestimate), an affordability calculator (BuyAbility), saved searches with personalized re-surfacing, agent-review pages, dual map/list search. Our own price-insight feature needs the same "estimate, not advice" framing already flagged for it.
- **Indomio.al / Immobiliare.it** (same network) — closest functional match: map search plus a reverse "buyer posts what they want" flow, functionally our `wanted_homes` table, already live in this exact market.
- **Duashpi.al** — largest Albanian portal by volume; a scale/SEO benchmark, not a UX one.
- **Airbnb / Compass / Notion / Linear** — whitespace, restraint, typography: the bar for cards, forms, and empty states.

## Repository shape — two apps, one Supabase backend

One `package.json`, two independently-shipping frontends against the **same** Supabase project (`xzzzhlwmzotibrxdqmcm`) — no mock data, no second backend, no forked schema:

- **Web (legacy)** — Vite + React 19 + React Router DOM v7, feature-first under `src/`. **No longer deployed** (DECISIONS.md W6, 2026-11-16): the production website is now the Expo app's web build. Kept, unbuilt, for a rollback window; no new work.
- **Mobile** (Expo, targeting an installed dev-client on Android/iOS, not a legacy prototype) — Expo SDK 58, React Native 0.88.0, `expo-router` (file-based, typed routes) at the repo root: `app/`, `components/`, `contexts/`, `hooks/`, `constants/`, `data/`, `lib/format.ts` + `lib/supabase.ts`.

**The website was erased and is being rebuilt as its own project in `website/`** (owner decision 2026-11-24, DECISIONS.md W10): the live address builds `website/` via `scripts/build-website.mjs` (a Vite + React site: home, search, listing pages, W11; `npm run website:dev`, see `website/README.md`) and keeps only what the phone apps rely on: `/privacy`, `/terms`, `/cookies` (from `src/features/legal/content/`), `/api/auth-relay`, `public/` (`/.well-known/`). Same Supabase backend; the phone apps are untouched. Everything below about the Expo web build describes the old website: that code is still in the repo but no longer deployed.

**The Expo app is the design and product source of truth** (owner decision 2026-10-21, DECISIONS.md W1; this reverses the earlier "web leads" rule). The website is moving to the Expo app's own web build (`npx expo export -p web`, deployed by the separate Vercel project in `deploy/expo-web/`), so web and app are identical by construction. Stage 2 is done (DECISIONS.md W6): the production Vercel project builds the Expo web export from the root `vercel.json`, on the same address. Do not delete `src/` until the owner ends the rollback window. Web-only pages live in the Expo app as `.web.tsx` routes with a native file that redirects home (`app/pricing`, `app/moderation`, `app/auth/callback`; Pricing must never ship in the store apps, Apple 3.1.1). On the web it is a classic website, not the phone app in a column (DECISIONS.md W5): a site header and footer instead of the tab bar, a landing-page Home (`app/(tabs)/index.web.tsx`), public pages up to 1280px and app screens in a 720px column (`constants/web-frame.ts`, `hooks/use-app-dimensions.ts`); maps on the web are Leaflet (`components/map/leaflet/`). i18n locale files are **shared** — `src/i18n/locales/*.json` is imported directly by both `src/i18n/index.js` (web) and `i18n/index.ts` (mobile); never fork them per-platform.

Each app has its own Supabase client singleton (`src/lib/supabase.js` for web, `lib/supabase.ts` for mobile) — that's correct, not a violation of the "one client" rule below, which is per-app (never a second `createClient()` call *within* either app).

## Commands

Web:
- `npm run dev` — Vite dev server, http://localhost:5173
- `npm run build` — production build to `dist/` (the Vite site, still production)
- `npm run test:e2e:website` — Playwright suite for the website in `website/` (`e2e-website/`, `playwright.website.config.ts`): every page signed out and signed in as the fixtures' agent, at phone and desktop width, with the same fake backend and failure rules as `test:e2e`, plus axe; served like the root `vercel.json` by `scripts/website/serve.cjs`
- `npm run test:e2e:expo` — Playwright suite for the website built from the Expo app (`e2e-expo/`, `playwright.expo.config.ts`): exports, runs the post-build step, serves it like `deploy/expo-web/vercel.json`; same fake backend and failure rules as `test:e2e`
- `npm run build:web-expo` then `node scripts/expo-web-postbuild.mjs <dir>` — the website built from the Expo app (`expo export -p web`), plus per-listing SEO pages, sitemap and robots; see `deploy/expo-web/README.md`
- `npm test` — Node's built-in test runner over `tests/**/*.test.mjs`; run a single file with `npm test -- tests/aiSchemas.test.mjs`
- `npm run test:e2e` — Playwright end-to-end suite (`e2e/`, `playwright.config.ts`), phone + desktop Chromium. Builds the web app to `dist-e2e/` against a fake Supabase host; `e2e/support/backend.ts` answers every backend call in the browser, so it runs offline and never touches production. Every test fails on a page error, console error or 5xx; `e2e/a11y.spec.ts` runs axe-core, with open accessibility bugs listed by rule in `KNOWN` (remove one when it is fixed). First run on a machine: `npm run test:e2e:install`. `PW_CHROMIUM_PATH=<chrome>` reuses an existing Chromium instead

Mobile:
- `npm run expo:lan` — start Metro; auto-detects the machine's real Wi-Fi LAN IP (`scripts/start-expo-lan.cjs`) instead of trusting Expo's own detection, which can pick a virtual adapter (Hyper-V, Bluetooth PAN) on this environment and hand the phone an unreachable address
- `npm run expo:go` — same, but forces Expo-Go-compatible mode. Needed because `expo-dev-client` is an installed dependency, which makes plain `expo start` (and `expo:lan`) target a custom dev-client deep link by default, not Expo Go — pass `--go` (or use this script) whenever the phone only has Expo Go installed
- `npm run expo:tunnel` / `npm run expo:tunnel:go` — tunnel mode (ngrok-backed) when LAN isn't reachable (client isolation, different subnets, phone on mobile data). Both route through `start-expo-lan.cjs --tunnel`, the single spawn site, so the Expo Go redirect-page rule below applies to them too. Use the `:go` variant for Expo Go: plain `expo start --tunnel` omits `--go`, so with `expo-dev-client` installed it advertises a dev-client URL that Expo Go refuses to open — the same trap `expo:go` avoids on the LAN path. **A tunnel fails in two different ways, and only one is loud.** Loud: `CommandError: ngrok tunnel took too long to connect`, and Expo exits, leaving nothing listening — the phone then reports `ERR_NGROK_3200`. Quiet, and worse: `Tunnel URL not found (it might not be ready yet), falling back to LAN URL` — Expo keeps running and advertises a **LAN** address, so on the very network you reached for a tunnel to escape, you are handed the address that network blocks. **This is why `expo:tunnel:qr` is the command to use on a restrictive network**: it verifies the public `.exp.direct` host is really serving before it draws anything, so the quiet fallback cannot reach your phone as a QR. **`ws@8` stays in devDependencies on purpose**: since @expo/cli 58.1.19 the tunnel is `@expo/ws-tunnel`, which needs `ws` 8 as a peer; React Native and Metro hoist `ws` 7, so without the direct dependency the tunnel dies with `TypeError: s.WebSocket is not a constructor` (2026-11-06)
- **When neither LAN nor a tunnel works, the phone's hotspot does.** Join the laptop to the phone's hotspot and both are on one tiny network nobody else administers: no client isolation, no VLAN split, no inbound filter, and no ngrok in the path — so plain `npm start` works and the bundle transfers at LAN speed rather than round-tripping through a relay. It is the fallback with the fewest moving parts, not a last resort, and it is the answer when a corporate network blocks ngrok as well as peer traffic. Log in to Expo (`npx expo login`) from a network that permits it before relying on the tunnel elsewhere — the credential persists, so it is once per machine, not once per network
- **Which command to use is decided by the network, not by preference**: `npm start` (LAN) at home — fastest, since the bundle goes straight over Wi-Fi; `npm run expo:tunnel:qr` on a restrictive network (corporate/guest Wi-Fi with AP client isolation, separate VLANs for wireless clients, or inbound filtering), where LAN cannot work no matter what the project does. Nothing in this repo can defeat client isolation or a firewall — that is a property of the network, and the tunnel is the supported way around it, at the cost of routing the bundle through ngrok
- **`npm start` — the one command for getting the app onto a phone.** Starts Metro in Expo Go mode, waits until it genuinely answers, then opens a scannable QR built from the address the server is actually on. Always regenerate rather than reusing a saved QR: the code encodes your machine's LAN address, and DHCP hands out a different one after a reconnect or a network change, which makes a saved code fail in a way that looks like a broken QR. The page polls the server and shows a live green/red state, so a stale code says so instead of silently failing. It also prints `[supabase] Phone app uses project <ref> (from <file>)` and warns when that is not `xzzzhlwmzotibrxdqmcm` — `.env.local` beats `.env`, and `vercel env pull` once filled it with a paused, integration-created project, which looks exactly like "listings never load"
- **`Could not connect to development server` with a working server usually means a cold build.** Metro builds on first request, and from an empty cache that took 7 minutes here (`iOS Bundled 416648ms`), so the phone gives up. `npm start` and `expo:tunnel:qr` therefore build the iOS and Android bundles (`scripts/warm-bundles.cjs`) before drawing the QR; wait for it. The e2e-expo build uses `--clear`, so `playwright.expo.config.ts` gives it its own temp folder: sharing one wiped the phone cache on every test run
- `npm run expo:staging` / `expo:staging:tunnel` — same as `npm start` / `expo:tunnel:qr`, but against the **staging** Supabase project `ronznvwqnamlygqghybu`: loads the git-ignored `.env.staging` (template `.env.staging.example`) for that one run via `scripts/with-env-file.cjs`, leaving `.env`/`.env.local` (production) untouched. Phase plan: `PROGRESS.md`, owner steps `MANUAL_STEPS.md`
- `npm run fix:supabase-key` — opens the dashboard's API Keys page, reads the anon key from the clipboard after you click Copy, validates it (right project, role `anon`, no characters a real key lacks), then writes URL + key into `.env.local` and `.env`. Exists because a key copied out of a chat that masks secrets arrives as `eyJhbGci` + `?`s and fails every request with 401 Invalid API key
- **The same two, named explicitly:**
  - `npm run expo:go:qr` — same Wi-Fi. Starts Metro, waits until `/status` actually answers, then opens the QR
  - `npm run expo:tunnel:qr` — **any network** (different Wi-Fi, mobile data, client-isolated Wi-Fi). Starts a tunnelled server and, before drawing anything, verifies the public `.exp.direct` host is really serving. Needs `npx expo login`: the tunnel address embeds your account name
  - `npm run expo:go:qr:fast` / `npm run expo:tunnel:qr:fast` — the same with `--no-dev --minify`: production JavaScript, a fraction of the 13 MB dev bundle and much faster on the phone. For testers and slow tunnels; no red error overlay
- `npm run expo:qr` — QR only, against a server you started yourself. Writes an SVG page rather than relying on Metro's terminal QR, which is drawn with block characters and frequently will not scan from Windows terminals. Refuses to emit a code unless a dev server answers. `--target=dev-client`, `--tunnel=<host>`, `--host=<addr>`, `--print`
- The URL in every case is built by `@expo/cli`'s own `UrlCreator`, never assembled by hand, so it honours `REACT_NATIVE_PACKAGER_HOSTNAME` (what `start-expo-lan.cjs` sets), `EXPO_PACKAGER_PROXY_URL`, Expo's `getIpAddress()`, and the rule that a tunnel host carries its port in the subdomain and must not have one appended
- **A QR that opens the browser instead of Expo Go is the interstitial, not a bad code.** `expo-dev-client` is a dependency here, and `--go` does not clear `isDevClient` — only `--dev-client` does — so `BundlerDevServer.isRedirectPageEnabled()` stays true and Metro's terminal QR is built from `interstitialPageUrl ?? nativeRuntimeUrl`. That interstitial is `http://HOST:8081/_expo/loading`, an ordinary web address, which a phone camera hands to the default browser. `start-expo-lan.cjs` sets `EXPO_NO_REDIRECT_PAGE=1` in `--go` mode so the QR falls through to `exp://HOST:8081`, the scheme Expo Go registers. Leave the picker on for development builds, where it is the right thing to show
- **`ERR_NGROK_3200` on the phone always means the same thing**: the `.exp.direct` name resolved but nothing was connected behind it — the server was not running, the tunnel never came up, or it has since stopped. It never means the QR is wrong. `expo:tunnel:qr` exists to catch that before you scan
- `npm run android` / `npm run ios` — `expo run:android` / `expo run:ios`, local native build. `ios` needs macOS + Xcode; not available on Windows — use EAS Build instead (`eas.json` already has a `development` profile: `developmentClient: true, distribution: internal`). Building an iOS dev-client via EAS requires a paid Apple Developer Program account — no free/local workaround exists once native modules or config plugins are involved (Expo Go remains free but drops any capability outside its fixed SDK, e.g. Apple Sign-In)
- **iPhone without a paid Apple account** — `.github/workflows/ios-sideload.yml` (run by hand) builds an unsigned Release `.ipa` on GitHub's macOS runners with `SIDELOAD_FREE=1`, which strips push and Sign in with Apple in `app.config.js` (a free Apple ID cannot sign them); install it with Sideloadly, re-sign every 7 days. Steps in `docs/IPHONE_SIDELOAD.md`. Needs the `EXPO_PUBLIC_SUPABASE_*` repository secrets
- `npx expo-doctor` — SDK/config compatibility checks; 21 checks, all passing offline-independent ones. There are no `android/`/`ios/` directories: this is a CNG project, so native config comes from app.json at build time and there is nothing to regenerate after an SDK bump

Shared:
- **CI** — `.github/workflows/ci.yml` runs on every push and PR: job `checks` (lint, `tsc`, `npm test`, web build), job `e2e` (`npm run test:e2e`; on failure the Playwright report is uploaded as the `playwright-report` artifact) and job `e2e-expo` (`npm run test:e2e:expo`, artifact `playwright-report-expo`). Uses no secrets and never reaches Supabase. Keep it green: run the same commands locally before pushing
- `npx tsc --noEmit` — type-checks both apps from one `tsconfig.json`
- `npm run lint` — runs `expo lint` (ESLint) across the whole repo, not a web-only linter
- **Code map (graphify, installed globally 2026-12-04)** — `graphify extract . --code-only` builds `graphify-out/` (git-ignored, local, no AI cost); then ask `graphify query "…"`, `graphify path A B`, `graphify explain X` before grepping. Refresh with `graphify update .` after big changes
- **Firefox and Safari (WebKit)** — `PW_ALL_BROWSERS=1 npm run test:e2e:website` adds them to the website suite (once: `npx playwright install firefox webkit`); CI stays Chromium-only

## Tech Stack — Ground Truth

> **The SDK is pinned to whatever Expo Go currently ships, and that is not a preference.** iOS Expo Go installs only the newest SDK and Apple offers no way to install an older build, so a project one SDK behind cannot be opened on an iPhone at all — it fails at the runtime check with "Project is incompatible with this version of Expo Go", before any of our code runs. SDK 54 was upgraded to 57 for exactly this reason (2026-08-19, reverted, then reapplied 2026-09-08 — see AUDIT.md Pass 8), and 57 to 58 on 2026-10-24 when the owner's iPhone Expo Go moved to 58 (AUDIT.md Pass 18). `expo install` needs api.expo.dev, which the cloud sandbox blocks: install `expo@~<sdk>` with npm, then run `EXPO_OFFLINE=1 npx expo install --fix`, which reads the versions from `expo/bundledNativeModules.json`. `expo-router` is in `expo.install.exclude`, so bump it by hand to the version that file names. Falling behind again re-breaks iPhone testing, so treat an Expo Go release as a deadline, not an option. The escape hatch, if the SDK must lag, is a development build rather than Expo Go — which on iOS needs a paid Apple Developer account.


| Layer | Web | Mobile |
|---|---|---|
| Frontend | Vite + React 19 + React Router DOM v7 | Expo SDK 58 + React Native 0.88.0 + expo-router |
| Styling | Tailwind CSS | `StyleSheet` + `constants/theme.ts` tokens (the source of truth now; `--fho-*` in the Vite site mirror them) — update both while both ship |
| Typography | `@import` Newsreader/Manrope/JetBrains Mono in `src/styles/theme.css` | Same three families via `@expo-google-fonts/*`, loaded in `app/_layout.tsx`'s `useFonts()` and gated behind the splash screen; family-name strings live in `constants/theme.ts`'s `Fonts` export. These are static per-weight font files, not variable fonts — pick the matching weight constant (`Fonts.sansBold`, etc.) rather than layering a `fontWeight` override on top |
| Backend | Supabase — Postgres, Auth, Storage, Edge Functions (shared by both apps) | same |
| i18n | i18next, JSONB per-listing translations, locale files shared with mobile | i18next, device-language detection, same shared locale files |
| Maps | `website/`: Google Maps (`@vis.gl/react-google-maps`) when `EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY` is set, Leaflet/OpenStreetMap without it (owner request 2026-11-30); legacy `src/` stays Leaflet | `react-native-maps` (Google on Android: `GOOGLE_MAPS_ANDROID_API_KEY`) |
| Native gesture/motion | — | `react-native-gesture-handler` + `react-native-reanimated` (already installed; `GestureHandlerRootView` wraps the app in `app/_layout.tsx`) |
| AI | Anthropic API, always via Supabase Edge Functions, never client-side | same Edge Functions |

> **Web migration status (2026-07-04): LANDED, incl. preflight.** Router v7 (7.18.x), Tailwind v4 with **preflight enabled**, feature-first `src/`. Cascade is `theme < base < components < utilities`, pinned by the inline `<style>@layer …</style>` in `index.html` — it must stay there and stay first (module hoisting loads page CSS before `tailwind.css`, so without it the first `@layer components` block would re-order the cascade and preflight would clobber component CSS). All legacy stylesheets are wrapped in `@layer components`, so utilities now override them. Fully converted to utilities: NotFound, SkeletonCard, ImageLightbox, MyListings (`skeleton.css`/`lightbox.css` deleted). Convert the rest opportunistically when touching a screen — delete each CSS file once empty. Compat shims (`.page-title`, `.page-subtitle`, button cursor) live in `@layer base` in `src/styles/tailwind.css`.

Supabase project ref: `xzzzhlwmzotibrxdqmcm`. Don't add a new library for something Tailwind, an existing hook, or an already-installed native module already solves — ask first.

**Design tokens**: accent `#ff7d1a` → `#e85d00` gradient; light + dark theme, persisted; mobile-first at every breakpoint (web) / phone-first with tablet split-view adaptations (mobile app, via `hooks/use-responsive.ts`).

## File Structure

**Web** — feature-first: `src/features/<domain>/{components,hooks,api,types}`. Shared UI in `src/shared/`, cross-cutting hooks in `src/hooks/`, Supabase + Anthropic clients in `src/lib/`. A new feature gets a new folder under `features/`, not a grab-bag file in `shared/`.

**Mobile** — route files under `app/` (expo-router: file path = route), reusable screen-agnostic components under `components/` (`components/property/`, `components/ui/`, `components/map/`), React Context providers under `contexts/` (auth, favorites, filters, theme), cross-cutting hooks under `hooks/`. `lib/format.ts` mirrors `src/lib/format.js`'s helpers (`priceSuffixKey`, `listingBadgeKey`, `getLocalizedText`, `whatsappUrl`, `formatPrice`) — when one gains a case (e.g. a new listing type), update both, they're two files with parallel APIs, not code-shared.

## Roles

Two live roles, chosen at signup:

- **Klient** (buyer/renter) — browse, filter, search · save favorites · contact an agent via WhatsApp · request a viewing · post a "wanted" listing when nothing matches (`wanted_homes`) · view agent profiles.
- **Agjent** — create/edit/delete listings · upload photos and video · manage leads and inquiries · manage viewings · view analytics · mark sold/rented · feature a listing.

**Planned — don't refactor around, but don't block on either**: Agency-admin, Super Admin, Photographer, Property Owner, Developer/Builder, Mortgage Partner. Keep `role` an extensible field plus a permissions layer, not a two-way `if/else` — that's what lets these slot in later without a rewrite.

## Non-Negotiable Rules

Proven across every build pass — enforce on every one, both apps:

- **Supabase** — one client per app (import the singleton, never call `createClient()` again) · RLS on every table, tested as Klient **and** Agjent · no polling, use realtime subscriptions or one-shot fetches · never write to the DB inside render, only in event handlers or `useEffect`.
- **React** — every data-dependent component ships all 3 states, loading (skeleton) → error (retry) → empty · memoize expensive card/list components (`PropertyCard`, etc.) with `React.memo` · never `navigate()`/`router.push()` inside `useEffect` without a `useRef` one-shot guard.
- **i18n** — zero hardcoded UI strings, everything through `t('...')` · DB content translation goes through the `translate-property` Edge Function, cached — one call per target language carrying title **and** description together, never one call per field · listing translations are cached against a source fingerprint in `properties.translation_meta`, and a translation an agent edited by hand is never regenerated without an explicit action · a key added on one platform's code path needs the underlying locale JSON key to exist for both, since the files are shared.
- **Security** — Anthropic key never in client code, Edge Functions only · photo/video uploads validate MIME type and size before upload (both apps do this client-side before the request, not just server-side) · storage bucket policies scoped by role, same as table RLS · AI Edge Functions rate-limit per user with a graceful fallback, not a silent failure.
- **Performance** — pagination 24 at a time via `.range()`, "Load more" appends, no unbounded fetches · web images always `loading="lazy" decoding="async"`; mobile images via `expo-image` · no `console.log` in shipped code, use the no-op-in-prod debug util.
- **Process** — match existing conventions in the file you're touching before introducing new ones · new work on a feature branch, never straight to `main`.

## Feature Request Protocol

When asked for a feature, work in this order — tight, not padded:

1. **Requirement** — restate it in a line or two, confirm scope.
2. **Where it lives** — feature-first path (and which app(s): web, mobile, or both).
3. **Data** — schema/RLS changes, or "none."
4. **Edge Function** — new/changed function, or "none."
5. **UX** — key calls: i18n keys, dark mode, mobile behavior (touch targets, safe areas, keyboard).
6. **Plan** — short step list.
7. **Code** — complete and compiling. No `// TODO`, no `// same as above`.
8. **Edge cases** — think like QA, not the happy-path author.
9. **Performance** — anything beyond the defaults above.
10. **Security** — anything beyond the defaults above.
11. **Future path** — one line on how this scales toward the planned roles.

## Don't Duplicate Here

- Full data model, feature status, language list, open business questions → `shtepia-ime-overview.md`
- Audit history / severity-ranked findings → `AUDIT.md`
- Pending human decisions & judgment-call log → `DECISIONS.md`
- Visual design system → `design-system/MASTER.md`
- Figma → code mapping (tokens, components, assets, icons, translation rules) → `design-system/FIGMA_RULES.md`
- The AI assistant (architecture, tools, limits, deploy) → `docs/AI_ASSISTANT.md`
- Cities, zones and their sources: generated, never hand-edited (`src/features/properties/data/locations.js` comes from `data/albania-locations.json`) → `docs/locations/SOURCES.md`

There is no `/godmode` skill file in this repo despite earlier documentation referencing one — running it will fail with "Unknown skill." The equivalent manual process (what actually shipped the audit passes in `AUDIT.md`): read-only diagnostics + live Supabase state gathered and written to `AUDIT.md` *before* any code change, findings classified (FIXED/DEFERRED/FALSE POSITIVE/NO ACTION REQUIRED/CONFIGURATION REQUIRED), only then fix — and only what the audit actually proved broken.

## Model Strategy in Claude Code

- Default: **Opus 4.8** for day-to-day work.
- Switch to **Fable 5** (`/model fable`) for big autonomous passes — multi-file migrations, long refactors, full-repo audits. It runs roughly 2x Opus's cost per token, so reserve it rather than defaulting to it.
- RLS/OAuth/security-adjacent steps may auto-reroute mid-run to Opus 4.8 — that's Fable 5's safety classifier, not a failure. `/model fable` switches back once you're past that step.

## Open Questions — Flag, Don't Guess

- Monetization: **decided 2026-10-14** — per-listing promotion + monthly agency plans, posting free (DECISIONS.md M1). Still open: payment provider, in-app vs web checkout, prices
- Full scope of the agency-admin role
- Whether Outlook/Microsoft OAuth is in scope
- Whether/when to pursue the paid Apple Developer Program account (blocks an installed iOS dev-client and any eventual App Store submission)

---
*Update as decisions land — keep this file true, not just thorough.*
