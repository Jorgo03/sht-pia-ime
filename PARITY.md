# PARITY.md: every screen on every platform

Owner rule (2026-12-01): every feature works on the phone app (iOS, Android) and on the website, and
every row here is "works" or "intentionally different" before a phase is approved. The website stays
its own project in `website/` (DECISIONS.md W10, confirmed by the owner 2026-12-01), so parity means
**same data, same server rules, same words**, not same screen code: both read the same Supabase
tables and functions, the shared locale files and the same design tokens. Feature-by-feature evidence
(which database call each feature uses on each side) is in `docs/APP_WEBSITE_PARITY_REPORT.md`.

## Status words

| Status | Meaning |
|---|---|
| works | Checked on that platform, with the evidence named in the row |
| works (sim) | Checked in a browser or emulator only, not on a real device |
| unverified | Built and type-checked, but not run on that platform by Claude. Needs the owner's phone |
| broken / missing | Does not work / does not exist there |
| different | Intentionally different; the reason and the other platform's fallback are in the note |

Claude has no iPhone or Android phone. Every iOS and Android cell is **unverified** until the owner runs
the checklist at the bottom on a real device; that is the one thing blocking this table from passing.

## Screens

Web columns: `npm run test:e2e:website` opens every page signed out and signed in as an agent at
320 and 390px (web mobile), 768 and 1024px (tablet, small laptop) and 1440 and 1920px (web desktop),
and fails on any page error, console error or axe
violation, overflow included. That proves each page **opens cleanly**, not that every flow on it works
end to end; flows are covered by the unit tests and the staging RLS matrix (PROGRESS.md Phase 5).
Pages the suite does not open are marked unverified.

| Screen / feature | App route | Website route | iOS | Android | Web mobile | Web desktop | Note |
|---|---|---|---|---|---|---|---|
| Home | `app/(tabs)/index.tsx` | `/` | unverified | unverified | works (sim) | works (sim) | Website is a landing page by design (W5); app home changed 2026-12-01 (no search bar, centred logo) |
| Search, filters, map | `app/(tabs)/explore.tsx` | `/search` | unverified | unverified | works (sim) | works (sim) | Website map: Google Maps when the key is set, Leaflet otherwise |
| Listing detail | `app/property/[id].tsx` | `/property/:id` | unverified | unverified | works (sim) | works (sim) | Website page has a pre-built head per listing (SEO) |
| City page | Explore filtered by city | `/city/:slug` | unverified | unverified | works (sim) | works (sim) | different: the app opens Explore on that city, the website has its own page for search engines |
| Sign in / sign up / reset | Profile tab, `app/auth/callback.tsx` | `/login`, `/signup`, `/forgot-password` | unverified | unverified | works (sim) | works (sim) | Email code, Google, LinkedIn on both. Sign in with Apple: app only, off until the Apple Developer account exists. Known axe colour-contrast exception on these three pages (listed in the suite) |
| Own profile, account settings | `app/(tabs)/profile.tsx` | `/account` | unverified | unverified | works (sim) | works (sim) | |
| Public profile (client / agent) | `app/user/[id].tsx`, `app/agent/[id].tsx` | `/user/:id`, `/agent/:id` | unverified | unverified | works (sim) | works (sim) | Suite opens `/agent/:id` only; `/user/:id` is the same page component. Readable slug URLs not built yet (see SEO) |
| Agent directory | `app/agents/index.tsx` | `/agents` | unverified | unverified | works (sim) | works (sim) | |
| Favourites | `app/favorites/index.tsx` | `/favorites` | unverified | unverified | works (sim) | works (sim) | |
| Compare | `app/compare.tsx` | `/compare` | unverified | unverified | works (sim) | works (sim) | |
| Saved searches + alerts | `app/saved-searches/index.tsx` | `/saved-searches` | unverified | unverified | works (sim) | works (sim) | |
| Wanted homes | `app/wanted.tsx` | `/wanted` | unverified | unverified | works (sim) | works (sim) | App entry point moved to the Profile menu 2026-12-01 |
| Buying from abroad guide | `app/guide.tsx` | `/guide` | unverified | unverified | works (sim) | works (sim) | App entry point moved to the Profile menu 2026-12-01 |
| Matches | `app/matches.tsx` | `/matches` | unverified | unverified | works (sim) | works (sim) | |
| Messages list + thread | `app/(tabs)/messages.tsx`, `app/messages/[id].tsx` | `/messages`, `/messages/:id` | unverified | unverified | works (sim) | works (sim) | Side-by-side list + conversation on desktop: not built (spec item, later phase) |
| Viewings | `app/viewings/index.tsx` | `/viewings` | unverified | unverified | works (sim) | works (sim) | Calendar week view on desktop: not built (later phase) |
| Notifications centre | `app/notifications.tsx` | `/notifications` | unverified | unverified | works (sim) | works (sim) | Bell no longer re-opens the page on a second tap (app, 2026-12-01) |
| Push notifications | `lib/push.ts` + Expo push | none | unverified | unverified | different | different | Browsers get no push; fallback is the notifications centre and email alerts for saved searches |
| Publish / edit listing | `app/listing/new.tsx`, `app/listing/[id]/edit.tsx` | `/listing/new`, `/listing/:id/edit` | unverified | unverified | works (sim) | works (sim) | App: camera and library; website: file picker |
| Import listings (CSV) | `app/listing/import.tsx` | `/listing/import` | unverified | unverified | works (sim) | works (sim) | |
| My listings | `app/my-listings/index.tsx` | `/my-listings` | unverified | unverified | works (sim) | works (sim) | Bulk select / sortable table on desktop: not built (later phase) |
| Listing statistics | `app/listing/[id]/analytics.tsx` | `/listing/:id/analytics` | unverified | unverified | works (sim) | works (sim) | |
| Agent dashboard | `app/agent-dashboard/index.tsx` | `/agent-dashboard` | unverified | unverified | works (sim) | works (sim) | Sidebar layout on desktop: not built (later phase) |
| Leads | `app/leads/index.tsx` | `/leads` | unverified | unverified | works (sim) | works (sim) | Kanban pipeline on desktop: not built (later phase) |
| Performance report | `app/performance/index.tsx` | `/performance` | unverified | unverified | works (sim) | works (sim) | |
| AI assistant (Era) | `app/assistant.tsx` | `/assistant` | unverified | unverified | unverified | unverified | Edge Functions only, same limits |
| Blocked users | `app/blocked-users.tsx` | `/blocked-users` | unverified | unverified | works (sim) | works (sim) | |
| Moderation (admin) | none on phones | `/moderation` | different | different | unverified | unverified | Web-only by design (`app/moderation.tsx` redirects home); the spec's phone quick-approve is a later phase |
| Pricing | none | `/pricing` | different | different | works (sim) | works (sim) | Must never ship in the store apps (Apple 3.1.1) |
| Mortgage calculator | `app/mortgage.tsx` (Profile menu) + on sale listings | `/mortgage` + on sale listings | unverified | unverified | works (sim) | works (sim) | One formula for both (`src/features/properties/lib/mortgage.js`, unit-tested). Added 2026-12-01 |
| Beach pages | Explore with town + zone filter | `/beaches`, `/beach/:slug` | different | different | works (sim) | works (sim) | Search-engine pages like the city pages; the app filters Explore by the same town and zone. Added 2026-12-01 |
| Privacy / terms / cookies | `app/privacy.tsx` etc. | `/privacy`, `/terms`, `/cookies` | unverified | unverified | unverified | unverified | Same text source (`src/features/legal/content/`) |
| Shared link opens the app | `app.config.js` `withAppLinks` | `/.well-known/*` | missing | missing | n/a | n/a | Code is ready; needs the Apple Team ID, the Play signing fingerprint and the domain (MANUAL_STEPS M10.1) |

## Not built yet (from the 2026-12-01 parity spec)

These rows are in the spec but have no screen on either platform yet. They are planned work, not
parity gaps: agency pages and agency invites, agency-member and agency-owner roles, admin dashboard
(queues, document review, audit log, charts), desktop power layouts (sidebar dashboards, sortable
tables with bulk select, kanban leads, calendar week view, side-by-side chat), XML import, PDF/print
of reports, invoices, biometric login, QR scanner, keyboard shortcuts. The owner will paste the part
of the spec that defines the account types before they are planned.

## SEO check of the public pages (2026-12-01, honest answer; nothing built yet)

The website is a client-rendered React app. What a search engine or a link preview gets today:

| Need | Today | Good enough? |
|---|---|---|
| Unique title, description, Open Graph image per listing | Yes, written into `property/<id>.html` **at build time** (`scripts/website/seo.mjs`) | Only for listings that existed at the last deploy. A listing posted after it shares with the generic site title and image until the next deploy |
| Same for agent / client profiles | No: `/agent/:id` and `/user/:id` get the generic head | No. WhatsApp/Facebook previews show the site, not the agent |
| Page content | Rendered by JavaScript in the browser | Google renders JavaScript, so it is indexed (slower); link previews never run it, they only read the head |
| Sitemap, robots, canonical | Yes (sitemap lists listings and profile owners) | Yes |
| Structured data (schema.org) | None | No |
| `hreflang` for 8 languages | No: one URL per page, language switched in the browser (`?lang=` is read, but no alternates are written) | No |
| Readable URLs (`/agjent/emri-mbiemri`) | No, ids only | No; needs a slug column in the database |

Proposed lightest fix, in this order (each its own small step, staging first):

1. **One Vercel function for the heads** (`api/meta`, plus rewrites for `/property/:id`, `/agent/:id`,
   `/user/:id`): reads the public row with the anon key and returns the built page with the right
   title, description, Open Graph image, canonical, `hreflang` alternates and schema.org JSON-LD
   (`RealEstateListing`, `RealEstateAgent`). Always fresh, no redeploy, no new library, no full
   server rendering. Cost: one small function call per page view of those three page types.
2. **Language in the URL for `hreflang`**: `?lang=en` alternates on every public page (works with
   the current routing; the function above writes them). Path prefixes (`/en/…`) are a bigger change
   and not needed for Google.
3. **Slug URLs**: a `slug` column on profiles (and agencies when they exist), filled from the name,
   unique, with the old `/agent/<id>` address redirecting to it. A migration, so staging first.

Full server rendering (Next.js or similar) is not proposed: it would mean a third copy of the pages.

**Step 1 and 2 built 2026-12-01** (owner: "Yes, build it"): `api/meta.js` + rewrites in `vercel.json`;
the per-listing files at build time are gone. Every listing, agent and client page now gets its own
title, description, photo (agents and listings only), canonical, 9 `hreflang` links and, for listings
and agents, schema.org data, in the language of `?lang=`. A missing or malformed listing answers 404
with noindex. Public pages built at deploy time also carry `hreflang`. Checked against the **staging**
database through the local server (real listing in English, real agent, missing listing); unit tests
in `tests/apiMeta.test.mjs`. Not yet deployed: production needs the owner's OK. Still open: step 3
(slug URLs), Lighthouse scores, and a live link-preview check (WhatsApp/Facebook) after deploy.

## Runs

| Date | What | Result |
|---|---|---|
| 2026-12-01 | `npm run test:e2e:website` (390px + 1440px, Chromium, branch `phase-10-parity`) | 92 passed, 0 failed (1.2 min) |
| 2026-12-01 | same suite at 320, 768, 1024 and 1920px (new projects in `playwright.website.config.ts`) | 184 passed, 0 failed (2.5 min) |

## Owner checklist on a real phone (turns "unverified" into "works")

On one iPhone and one Android phone, signed in once as a client and once as an agent:
open Home, Explore (filter + map), a listing (photos, save, WhatsApp), Wanted and the Guide from
Profile, Messages (send one), Notifications (tap the bell twice: stays put), publish a listing with a
camera photo, switch language and dark mode, sign out. Report anything that looks wrong with a
screenshot, and Claude updates this table.
