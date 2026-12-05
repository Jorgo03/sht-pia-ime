# DECISIONS.md — needs your input / your console access

Things I could not (or should not) resolve autonomously. Everything else in
AUDIT.md was fixed; see the final report for the change log.

---

## ═══ COLOUR — 2026-11-03 ═══

### C1. White text on orange: keep the brand orange (DECIDED by owner, 2026-11-03)

White on `#ff6b00` is 2.85:1 and on `#e85d00` 3.5:1, below WCAG AA (4.5:1).
A darker fill (`#c24e00` → `#a84300`, white 4.8:1) was built and passed axe
(commit d97b961), but the owner did not like the look and it was reverted
(ba2d0c2). The brand orange stays; these remain the only known axe failures.
To revisit, `git revert ba2d0c2` brings the darker fill back.

### C2. AI chat back, as "Era" (DECIDED by owner, 2026-11-26; parked 2026-11-04)

**Current (2026-11-26):** the owner turned AI chat on, first on the website
("turn both on"), then in the phone apps ("put Era in the phone app too").
The assistant is now **Era**, with a drawn portrait: a button in the
bottom-right corner (website: every page, `website/src/features/era/`; phone
apps: the tab screens above the tab bar, `components/era/era-button.tsx`),
the `/assistant` screen, and the chat on each listing. `AI_CHAT_ENABLED = true`
in `constants/features.ts` (phone apps) and `website/src/lib/features.js`
(website). The old Home "Pyet asistentin AI" entry and Search ✦ button were
replaced by Era's button.

**2026-11-28, Era without a paid AI model (owner):** the Anthropic key was
rejected (401) and the owner does not want a paid API. Era now reads the
question with plain rules (type, sale/rent/daily, city, budget, rooms, area,
amenities, order; 10 languages) and counts the listings straight from the
database: "Po llogaris tani. Rezultati: 10 apartamente në shitje në Durrës."
with the listings under it, "më shumë" for the next 12, "po me ashensor?" to
narrow the last search, and fixed answers about the app (publishing,
favourites, saved searches, viewings, contacting an agent, account, privacy).
Code: `src/features/assistant/lib/era.js` (shared by
`website/src/features/era/EraChat.jsx` and `lib/assistant.ts`), tests
`tests/era.test.mjs`, e2e X43–X47. It reuses the checked filters in
`supabase/functions/ai-assistant/logic.js`; the `ai-assistant` Edge Function
is no longer called. Not covered: comparisons as a table (Era points to
Compare instead). The per-listing assistant followed the same day: it answers
from the listing's own fields (price, area, rooms, bathrooms, floor, year,
location, sale/rent, amenities, status) and from description sentences that
mention what was asked; anything else shows the seller's contact
(`src/features/properties/lib/listingAnswer.js`, `tests/listingAnswer.test.mjs`,
e2e X50–X51). Neither Edge Function is called any more.

History (2026-11-04): the owner wanted AI chat later, not now. Hidden behind `AI_CHAT_ENABLED = false`
in `constants/features.ts`: the Home "Pyet asistentin AI" entry, the Search ✦
button, the `/assistant` screen (redirects Home) and the chat on each listing.
The Vite site's listing chat is off too (`aiAssistant: false` in `src/lib/flags.js`).
Kept: all the code, the `ai-assistant` and `ai-listing-assistant` Edge Functions
(nothing calls them now), the locale strings and the tests (the AI chat e2e
tests skip while the switch is off; X52 checks nothing shows). Not chat, so
unchanged: AI search, listing translation, the agent's listing-writing help.
To bring it back: set both switches to true, and replace `ANTHROPIC_API_KEY`
first (it was rejected with 401 on 2026-11-04).

---

## ═══ WEBSITE STARTED AGAIN — 2026-11-24 ═══

### W13. Website sign-in looks exactly like the app's (DECIDED by owner, 2026-11-26)

Owner: "the login page i want it just as it is on my app with all details,
because it is perfect there, make it to look identically". The website's
/login, /signup and /forgot-password are now one screen
(`website/src/auth/AuthScreen.jsx`) rebuilt from the app's signed-out Profile
screen with its exact values (dusk sky + skyline, 600px card on desktop, fonts,
colours, icons, Client/Agent switch, Google/LinkedIn/Email code, emailed codes,
error panel with its suggestions). This replaces W12's three account-type cards:
like the app, an office is an Agent account whose Office Name is required. On
these pages the top bar is the app's own (orange text wordmark, white menu;
64px on phones, 73px with the wordmark 104px in on wide screens), the footer is
hidden and the scroll indicator too, as in the app; the headline uses the app's
own Newsreader font files. Checked element by element against the app's web
build (deployment of 802c6e9) with a Playwright script that answers Supabase's
email requests itself (nothing sent): 9 states (sign-in, sign-up, agent
sign-up, Email code, its code step, the sign-up code step, and the three reset
steps) at 390, 768, 1024 and 1280px. Every text run, field and code box matches
in position and size, with zero differences reported (the sign-in text wraps
with pre-wrap like React Native Web's <Text>, so line ends measure the same).

### W12. Website sign-in for buyers, agents and real estate offices (DECIDED by owner, 2026-11-26)

Owner: "add the login page because the app will be used by users, real estate
agents, and real estate offices". Added `/login`, `/signup`, `/forgot-password`
and `/account` to `website/`, on the phone app's accounts and rules. No database
change: an office is an `agent` profile whose agency name is required (it is what
the agencies directory shows); the website records `account_type: 'office'` in
user metadata to tell it apart from an agent who named their agency. Listing
management stays in the app for now; `/account` edits name, agency/office name
and phone through the shared profileForm rules. Not tested end to end with a
real new account (creating one writes to production); sign-in errors,
validation and redirects were tested against the live project.

### W11. The new website: home, search and listing pages (DECIDED by owner, 2026-11-26)

Built in `website/` (Vite + React, plain CSS, no new dependencies), inspired by a
photo-hero reference the owner supplied but with Shtëpia.ime's own logo, colours
and text. Owner's answers: sections Latest listings, Browse by city, Agents &
agencies, Get the app; scope home + search + listing page; hero photo
AI-generated; all app languages (10). Public reads only, no sign-in. Search uses
the app's shared filter code, so both return the same homes. The app-store
buttons show "coming soon" until store listings exist; the agents section shows
an invitation while no listing has an agent. The page is indexable again (W10's
`noindex` is gone). Details: `website/README.md`.

### W10. The website is erased and rebuilt as its own project (DECIDED by owner, 2026-11-24)

The owner: "erase everything on website, i want to build it from the
beginning", choosing "New separate website" (the phone apps untouched) and,
for the live address, "erase it and i will bring something new".
Done:
- The live address no longer serves the Expo app's web build. It builds
  `website/` (scripts/build-website.mjs): an empty home page, marked noindex
  until the new design arrives.
- Kept, because the phone apps depend on the address: `/privacy`, `/terms`,
  `/cookies` (rendered from `src/features/legal/content/`, the texts the apps
  show; the app stores require a privacy URL), `/api/auth-relay` (Google
  sign-in back to the app), `public/` (icons, `/.well-known/` app links).
  Links shared from the apps (`/property/<id>`, `/user/<id>`, `/agent/<id>`)
  open the home page until the new site has those pages.
- Nothing deleted from the phone apps or the database. The Expo web code
  (`components/web/`, the `.web.tsx` routes, `e2e-expo/`) stays in the repo
  for now: the apps share files with it, and removing it is a separate,
  careful step once the new website exists. W1-W9 below describe the old
  website and no longer apply to what is live.

## ═══ WEBSITE FROM THE APP — 2026-11-16 ═══

### W9. The website follows the reference site's look closely (DECIDED by owner, 2026-11-16)

The owner, pointing at equitifyasset.com again: "make just like this one".
Followed: its layout and visual language, studied in a browser (computed
fonts, colours, sections). Not copied: its name, text, logos or photos.
Shtëpia.ime keeps its own words, orange and data. On the web:
- Home is full-bleed: a full-screen dark hero under a transparent header
  (white uppercase links in a pill, orange pill button) that turns solid once
  scrolled past (`lib/web/hero-state.js`);
- big thin headings with tight letter-spacing (Manrope 400; the reference
  uses Aspekta, which the app does not ship);
- light sections framed by thin grid lines with small orange corner squares,
  numbered cards (01, 02), a dark "how it works" band, live numbers in large
  thin figures, a dark services grid with an orange glow, the newest homes
  in a horizontal row, a dark closing band;
- a black footer: large headline, call to action, link columns, the brand
  symbol large in the corner.
Photos (owner, 2026-11-17: "Pick free stock photos"): two free Unsplash
photos, credited in `assets/web/CREDITS.md`: Tirana's towers for the hero,
Sarandë from the air for the closing band, each under a dark shade so the
white text reads. A photo of Skanderbeg Square was left out: it is covered in
sponsors' banners.

### W8. Plazh and Currila are Durrës areas again (DECIDED by owner, 2026-11-16)

The locations audit (2026-11-14) removed both: no official source lists them
as a place. The owner asked for them back. They are kept as real-estate area
names (type `zone`, like "Myslym Shyri"), located by OpenStreetMap: Plazh at
the "Durrës Plazh" railway halt (node/11001912339), Currila at the "Kodër
Currila" stop on Rruga e Currilave (node/12572443763). Changed in
`docs/locations/decisions.json`, regenerated per docs/locations/SOURCES.md,
and the two rows added to the live `public.locations` (661 rows). The
database guard accepts them on a Durrës listing and still refuses invented
zones.

### W7. Website parity pass (JUDGMENT CALLS, 2026-11-16, owner may reverse)

From the owner's parity brief (docs/APP_WEBSITE_PARITY_REPORT.md):
- City lists show Tirana, then Durrës, then the rest alphabetically
  (`orderCities`); the generated dataset itself is unchanged.
- Agent-only screens (dashboard, leads, report) show a client an
  "agents only" notice; the database already gave clients nothing.
- Plazh and Currila: added on the owner's yes (W8).
- The page keeps scrolling inside its container (React Native for web); the
  wheel now also works over the margins. A true document scroll would mean
  restructuring every screen.

### W6. The production website is the Expo web build (DECIDED by owner, 2026-11-16)

The owner: "change it with the link of web on vercel, because that is a
mobile version, add this one instead of it". W1 stage 2 and W2's hold are
lifted for the website: the production Vercel project
(real-estate-app-hazel-seven.vercel.app) now builds the Expo web export from
the root `vercel.json` instead of the Vite site, on the same address. No
domain or dashboard change: the build reuses the project's VITE_SUPABASE_*
variables when EXPO_PUBLIC_ ones are absent. `src/` is kept, unbuilt, for a
rollback window: to roll back, promote the last Vite deployment in Vercel, or
restore the previous root `vercel.json`. The build also writes title,
description, canonical and language links into every public page's HTML
(the static render no longer writes head tags by itself).

### W5. The website looks like a website, not like the app (DECIDED by owner, 2026-11-16)

The owner pointed at equitifyasset.com: "i want it just like this one, don't
make like app", and chose "website style". Reverses W1's "the website looks
like the app" for the web only; the phone apps are unchanged, and the
website is still the Expo app's web export (one codebase, same features,
same orange palette and fonts). Its structure was followed, not its text,
brand or images. On the web:
- a full-width site header (components/web/site-header) on every page:
  brand, menu (Home, Search, Wanted homes, Agencies, Buying from abroad),
  language/currency, notifications, theme, "List your home", account. No
  bottom tab bar;
- Home is a landing page (components/web/website-home, app/(tabs)/index.web.tsx):
  hero with search, live numbers from the database, newest homes, how it
  works (4 steps), what the site offers (6 cards), cities, a closing call to
  action and the footer (components/web/site-footer);
- public pages are drawn up to 1280px; signed-in app screens in a centred
  720px column (constants/web-frame.ts).

### W4. The website is built from the Expo app, to the owner's brief (DECIDED by owner, 2026-11-16)

Un-parks W2's website work (not the domain). Gap report: `docs/WEBSITE_GAP.md`.
The owner approved the recommendations as a set:
- **Languages:** add Greek (el) and Turkish (tr), keep Polish and Russian:
  10 languages. el and tr are machine-translated and need a human review.
- **Desktop layout:** wide screens get a desktop layout on Home, Search
  (filter sidebar on the left) and Property; every other screen stays a
  centred column.
- **Database:** the live schema stays; no renames to the brief's names.
- **Deploy:** the `deploy/expo-web` preview project may be set up; the
  production domain stays on the Vite site (W2 stage 2 still off).
- **Built without database changes:** hreflang and canonical tags, cookies
  page, public wanted-homes board, remote-buying guide, data-export request.
- **Database changes approved:** price history and a currency toggle with
  daily rates. Fair price and listing integrity wait for a new Anthropic
  key. Agent verification and stats in moderation: not approved yet.

## ═══ ONE CODEBASE — 2026-10-21 ═══

### W1. The Expo app is the source of truth; the website becomes its web build (DECIDED by owner)

Approved "two-stage Expo web" after the parity audit (all 17 shared screens
differed). Stage 1: `deploy/expo-web` is a separate Vercel preview project of
`expo export -p web`, with the website-only pages ported (privacy, terms,
pricing, moderation, OAuth callback), page titles, pre-rendered listing pages
and a 480px column. Stage 2, only on the owner's approval: move the
production domain, then retire `src/`. Accepted trade-off: the first page
load is heavier than the Vite site (one ~0.9 MB compressed script versus
~0.3 MB), and the 164 Vite e2e tests must be rewritten for the new build
before the switch.

### W2. Website parked; the store apps come first (DECIDED by owner, 2026-10-21)

The owner will design a new website later. Until then the Vite site in `src/`
stays in production with bug fixes only, and the `deploy/expo-web` preview
(W1 stage 1) is not being set up. Stage 2 of W1 (moving the domain, retiring
`src/`) is off. All work now goes to finishing the Expo app and releasing it
on the App Store and Google Play.

### W3. The Google/LinkedIn sign-in relay accepts the owner's own Expo tunnel (JUDGMENT CALL, 2026-11-06, owner may reverse)

Symptom: on Android, through `npm run expo:tunnel:qr`, Google sign-in left
the tester on the Vercel website instead of returning to Expo Go. Cause:
Expo Go's `exp://` address cannot be allow-listed in Supabase, so the app
sends the sign-in through the website's `/auth/callback?rt=<app address>`,
and the relay (`src/lib/oauthRelay.js` and its two inline copies) refused
every tunnel host. The page then signed the tester in on the website. On the
owner's Wi-Fi (an iPhone at `exp://192.168.x.x`) the relay forwards, which is
why iOS worked.

The 2026-10-26 refusal stands for ngrok tunnels (`*.exp.direct`), whose names
anyone can register. The tunnel Expo now uses has names of the form
`c-<account>-<id>-<id>.on.expo.app`, issued by Expo's server for one account
(`createSignedTunnelUrlAsync`; names a user picks go to `boltexpo.dev`). The
relay now also accepts exactly `c-jorgo03-<id>-<id>.on.expo.app`, no port, on
the app's callback path, as `exp://` or `exps://`. The tunnel is https, so
Expo Go's address for it is `exps://`: the first version accepted only
`exp://`, and the auth logs (2026-11-07 23:44) show that sign-in still ending
on the website. Remaining risk: whoever can start a tunnel as the
jorgo03 Expo account. Takes effect when the website is next deployed from
master. A development build (`shtepia-ime://`) never needs the relay. To
reverse: delete the `OWNER_TUNNEL` line in the module and in both inline
copies.

## ═══ MONETISATION — 2026-10-14 ═══

### M1. Paid products: listing promotion AND agency monthly plans (DECIDED by owner)

Resolves the "Monetization model" open question in CLAUDE.md. Posting stays
free for owners and agents; revenue comes from promoting a listing (per
listing, fixed days, no auto-renew) and monthly agency plans (higher listing
cap, promotion credits, verified badge, analytics). Design:
`replica/payments-plan.md`. Still open: payment provider (depends on where
FHO is registered), in-app purchase vs web-only checkout, and the prices,
caps and credits (`/replica-launch`). Schema not applied — awaits approval.

Answered the same day: **company registered in Albania**, so no standard
Stripe account; candidates are Paddle (merchant of record, lists Albania;
seller eligibility unconfirmed) or a bank virtual POS such as Raiffeisen
raiAccept (supports recurring). **Checkout is website-only**: the phone apps
show plan and promotion status, with no in-app purchase and no Apple/Google
fee. Schema **applied 2026-10-14** after the owner's review
(`20261014214726_add_payments_foundation`); 14/14 live checks as agent,
client, signed out and payment server, in a rolled-back transaction.

### M2. Website-only checkout conflicts with Apple 3.1.3(b): AWAITING OWNER DECISION (2026-10-24)

The rules were read on 2026-10-24 on Apple's guidelines page. M1's plan is to
sell only on the website, with the apps showing plan and promotion status.
That works under Google Play's rules: a consumption-only app may mention web
purchases, as long as it has no links. Apple's rules are stricter:

- **3.1.1:** unlocking features inside the app must use in-app purchase.
- **3.1.3(b):** something bought on the website may be used in the app only if
  the same item is also available as an in-app purchase.
- **3.1.1(a):** outside the US storefront, the app may not link or call people
  to an outside purchase.

Agency plans (listing caps, analytics, badge) and promotions are used or shown
inside the app, so web-only selling risks rejection on iOS.

Plan (`docs/PLANI_I_PUBLIKIMIT.md`, phase 9):

- Ship 1.0 with no payments.
- Then the owner chooses one of three routes:
  - **A** (recommended): web checkout plus in-app purchase;
  - **B:** web only, accepting the iOS risk;
  - **C:** in-app purchase only.
- The website `/pricing` stays off until that choice is made.

## ═══ AUTH INCIDENT REMEDIATION — 2026-08-19 ═══

Full findings in `AUTH_AUDIT.md`; fixes on branch `fix/auth-recovery-and-validation`.
One judgment call from that pass needs your read, since I deliberately left
a security-advisor finding half-addressed rather than risk breaking a working
feature:

**`current_user_is_agent()` / `buyer_has_open_wanted_home(uuid)` are still
callable by `anon`.** Supabase's security advisor flags this (both are
`SECURITY DEFINER`). I fixed the same finding for a third function,
`claim_role`, which was risk-free to tighten. These two are different: both
run *inside* `public.profiles`' own SELECT policy, which `anon` also
evaluates for the public `/agent/:id` page and property-listing agent info —
logged-out visitors reading an agent's profile is an intentional feature, not
a bug. For an agent row, `role = 'agent'` short-circuits before either
function is ever called, so revoking `anon`'s access wouldn't touch that
path. But for a *non-agent* row, none of the policy's earlier conditions are
true for an anonymous caller, so Postgres has to evaluate the function call
to resolve the expression — and if `anon` lacks EXECUTE, that's not "row
excluded," it's the whole query erroring out with "permission denied." I
could not fully verify every anon-reachable query path never touches a
non-agent row, so I left this alone rather than risk silently breaking the
public agent-profile pages.

The clean fix is restructuring the policy so an anon caller never reaches
that branch at all — something like adding an explicit `auth.role() =
'authenticated' AND (...)` guard around the wanted-home clause, so the
function calls are structurally unreachable for anon instead of merely
returning false. That's a real but small policy change, deliberately not
made in this pass since it wasn't the confirmed incident and deserves its
own focused review rather than being bundled into an auth-recovery fix. Say
the word and I'll do it as its own change, with the same before/after
verification approach as the rest of this pass.

## ═══ MASTER-PLAN PASS — 2026-07-13 (branch feature/booking-otp-ai-polish) ═══

### MP1. OAuth providers — how Task 1 maps to reality

**How Google is wired (audit):** `Profile.jsx` button →
`AuthContext.signInWithProvider('google')` → `supabase.auth.signInWithOAuth`
(PKCE, `redirectTo: {origin}/auth/callback`, no extra queryParams — the
offline/consent params were removed 2026-07-12 after they caused Google's
legacy consent screen to hang). GoTrue handles the provider handshake at
`https://xzzzhlwmzotibrxdqmcm.supabase.co/auth/v1/callback`; the app's
`/auth/callback` route exchanges the code and fails fast on error params.
User rows land in `auth.users` (provider recorded in
`raw_app_meta_data.provider` / `auth.identities`); `handle_new_user` creates
the `profiles` row. **There is no custom `users` table and none is needed —
the plan's "provider column" is Supabase's identities table.**

**Duplicate accounts across providers:** GoTrue links sign-ins to one user
by verified e-mail (identity linking) — a second provider with the same
verified address attaches to the existing user rather than duplicating.
No app code required.

**Apple + LinkedIn:** fully implemented app-side
(`signInWithProvider('apple' | 'linkedin_oidc')`, shared callback, error
states). Buttons removed 2026-07-12 at owner's request until the providers
are actually enabled in the dashboard (they still show as disabled in GoTrue
settings — §P2-G). Re-adding = paste the two buttons back in Profile.jsx.
This plan task does NOT override that newer decision.

**Microsoft/Outlook (azure):** still the CLAUDE.md open question — decide
in-scope first. When yes, the checklist is:
1. Azure Portal → Entra ID → App registrations → New registration
   (supported accounts: personal + work/school for consumer Outlook).
2. Redirect URI (Web): `https://xzzzhlwmzotibrxdqmcm.supabase.co/auth/v1/callback`.
3. Certificates & secrets → new client secret → copy the VALUE immediately.
4. Supabase Dashboard → Auth → Providers → **Azure**: enable, paste
   Application (client) ID + secret; set the tenant URL if restricting.
5. App code: one button calling `signInWithProvider('azure')` with
   `options.scopes: 'email'` — the existing pattern handles the rest.

### MP2. Test-listing cleanup — AWAITING YOUR APPROVAL + review-gate call

**Deletion candidates (nothing deleted):** the 8 listings owned by
`system@shtepia.ime` (created 2026-05-15, Unsplash stock photos, all
"Tiranë …" — Blloku ×2, Myslym Shyri, Selvia, Liqeni i Thatë, Komuna e
Parisit, Don Bosko, + the €650 rental). One more listing is YOURS
("Aparrtament modern 2+1 Pazar i Ri", jorgo.dhaskali@gmail.com, real photos,
2026-07-12) — kept unless you say otherwise. Reply "delete the 8 seed
listings" and it's one statement.

**Review gate:** `pending_review` is now a legal status and RLS already
hides it from the public. The publish default was NOT flipped: there is no
admin/review UI (Super Admin is a planned role), so defaulting new listings
to pending_review would strand every listing invisible with nobody able to
approve it. When the admin role ships, flipping the default is a one-line
change in NewListing.jsx + a review queue screen.

### MP4. Reminders — what shipped vs. what's infra-gated

The plan's `meetings` table already exists as `viewings` (agent_id,
property_id, client, datetime, status, notes — richer than spec'd), so no
new table. Shipped: header notification bell for signed-in users — badge
with the count of requested/confirmed viewings in the next 48h, dropdown
listing the next 5 with date/time/status, links to /viewings; refreshes
every 5 min. **Not shipped: the 30-minutes-before email/push reminder** —
it needs (a) an email provider (P2-D still unanswered) and (b) push infra
that doesn't exist for this web app (would be Web Push + service worker, or
FCM if the Expo app ever ships). Pick the email provider and I'll build the
pg_cron + Edge Function pipeline next pass.

### MP5. Request broadcast — mapped onto wanted_homes

`requests` table ≙ existing `wanted_homes`; "broadcast to relevant agents" ≙
the agent-dashboard "Buyers looking now" feed (already live); "My Requests"
≙ /saved-searches wanted tab (already live). Newly shipped: natural-language
entry on the wanted-home form — free text → `ai-parse-search` Edge Function
(needs ANTHROPIC_API_KEY set, §0; degrades to manual fields) → prefills
city/type/budget/beds, plus a live "listings matching right now: N" count.
Proactive push notifications to agents on new requests: same infra gap as
MP4 — logged, not faked.

### MP7. Store deployment prep — needs the Expo-vs-web decision first

Task 7 (app.json bundle IDs, EAS profiles, store builds) targets the
**legacy Expo tree**, but the shipping product is the Vite web app — the
Expo app hasn't been touched since the July migration and lacks every
feature built since (messaging, viewings, saved searches, AI, the redesign).
Doing EAS work now would ship a stale prototype to the stores. Decide first
(DECISIONS §11): (a) mobile = PWA wrapper of the web app (Capacitor — one
codebase, fastest to store), (b) revive the Expo app (weeks of re-porting),
or (c) web-only for launch. What DOES apply today regardless:
- Production **Site URL + Redirect URLs** in Supabase Auth config before
  launch (§4) — currently localhost-only.
- **Privacy policy page** — required by both stores AND by GDPR for the web
  app; needs your data-retention answers before I draft it in 8 languages.
- **Moderation** — the pending_review status from MP2 is the hook; needs
  the admin role/UI.

### MP-note. Model names in the plan
The plan's "Sonnet 4.6 / Opus 4.6" don't exist (current: Sonnet 5,
Opus 4.8, Haiku 4.5), and its claim that "there is no Anthropic model named
Fable" is wrong — Fable 5 is the model that executed this pass. Harmless,
but worth knowing the plan was drafted against stale model knowledge.

## ═══ VISUAL PASS — 2026-07-12 (branch feature/visual-redesign) ═══

### V-1. ui-ux-pro-max skill not installed
The mission's Phase-1 script does not exist in this repo (`skills/` absent).
`design-system/MASTER.md` was authored by hand to the same parameters
(variance 7 / motion 6 / density 5) on top of the existing token system.
Install the skill and re-run if you want its generated baseline compared.

### V-2. Navy (#0a2f63) added as token only
The brand navy now exists as `--fho-navy` (lifted to `#9db8e0` in dark theme
for contrast) but is not yet APPLIED anywhere — the warm-paper + orange
identity is strong and injecting navy without a product surface for "trust"
elements (verified badges, agency links) risked muddying it. Sanity-check:
tell me where you want navy used and it's a one-line change per spot.

### V-3. New feature pages left inline-styled
Viewings / SavedSearches / AgentDashboard / PropertyDashboard use inline
styles (written pre-redesign). They inherit global focus/stagger polish only.
Restyling them to CSS classes is mechanical but touches brand-new features —
deferred to keep this pass zero-risk.

### V-4. MyListings 30px icon buttons kept
Below the 40px touch floor, but the dense row layout depends on them.
Flagged, not changed — say the word and I'll enlarge to 38px with tighter
padding.

### V-5. Verification method
The Claude browser-pane screenshot pipeline died mid-session (harness bug),
so visual verification used headless Chrome captures (both themes, Home +
Detail + Profile + Search) plus computed-style probes. A temporary
`public/__set-theme-light.html` helper was created for light-theme capture
and deleted afterwards.

## ═══ PASS 2 — 2026-07-11 ═══

### P2-A. Phase 3 feature log (built / skipped)

**Built:**
- **Viewing scheduling end-to-end** — schema + RLS existed with zero UI; the
  single biggest missing marketplace loop (every comparable portal has tour
  booking). Property-page CTA → request sheet → `/viewings` manage page
  (client cancel / owner confirm-decline). RLS verified as client, owner,
  and stranger via transaction-scoped SQL simulation.
- **Saved searches + wanted homes management (`/saved-searches`)** — both
  create-flows existed but no view/run/delete UI; data went in, nothing came
  out. Wires the previously-dead Profile row.
- **Agent dashboard v1** — replaced the "coming soon" placeholder: active
  listings / 30-day views / conversations / leads stat cards, pending
  viewing requests inline (confirm/decline), and the open wanted-homes feed
  (Indomio-style reverse marketplace, agent side — RLS already allowed it).
- **Search sorting** (newest / price ↑ / price ↓) — table stakes; URL-param
  driven so share/back behave.

**Skipped, with rationale:**
- **Price insight** — still flagged per your standing constraint (§0b below);
  decision checklist unanswered.
- **AI recommendations / photo tagging** — ANTHROPIC_API_KEY still unset
  (§0); building more AI surface before the existing three features can even
  run adds nothing.
- **Mortgage calculator** — high value for diaspora buyers but needs a
  product decision on Albanian bank rate assumptions; a wrong default rate
  is worse than no calculator.
- **Saved-search email alerts** — `alerts_enabled` toggle now exists in the
  UI, but sending requires cron + email infrastructure (Resend/SES +
  pg_cron); infra choice is yours (see P2-D).

### P2-G. Apple/LinkedIn: credentials entered, but the providers are NOT enabled (2026-07-12)

Verified live against GoTrue (`/auth/v1/settings`): `apple: false`,
`linkedin_oidc: false`, `google: true`. Clicking either button reaches the
correct authorize URL and GoTrue answers
`400 "Unsupported provider: provider is not enabled"`. The client ID/secret
being saved is not enough — the provider's **Enable** toggle in
Dashboard → Authentication → Providers must be on (and the change saved).
App-side wiring is complete and verified; no code change is needed after
you flip the toggles. Note LinkedIn has two dashboard entries — enable
**LinkedIn (OIDC)**, not the deprecated "LinkedIn".

**Update 2026-07-12:** per your call, the Apple and LinkedIn buttons are
removed from the sign-in screen until the providers are enabled.
`signInWithProvider` and `/auth/callback` still support them — re-adding is
just the two buttons in `Profile.jsx` (a comment there marks the spot).

### P2-B. 8 orphaned storage files — approve deletion

`property-images/9c47f15e-…/1783195…` (8 files, 2026-07-04) are referenced by
no listing — leaked by the old upload-then-insert flow (now fixed: submit
failures clean up after themselves). I don't delete data without your OK.
One-liner to remove them after you confirm, or delete the folder in
Dashboard → Storage.

### P2-C. AddSheet agent actions "viewing"/"open house" are half-wired

They navigate to `/new-listing?openHouse=0|1` — params the wizard ignores.
Open-house events need a product definition (separate table? a flag on
listings?) or the two actions should be removed from the sheet.

### P2-D. Saved-search alerts need infra

The bell toggle on `/saved-searches` writes `alerts_enabled`, but nothing
sends alerts. Needs: pg_cron (or scheduled Edge Function) matching new
listings against saved filters + an email provider. Say which provider and
I'll build the pipeline next pass.

### P2-E. Sort mixes rent and sale prices

"Price ↑" ranks a €650/month rental above a €95,000 sale. Correct per the
data model (one `price` column), debatable per UX. Options: force a listing
type before allowing price sort, or sort within type groups. Product call.

### P2-F. Seed listings carry the dummy phone 355691234567

The 8 seed rows have `contact_phone = '355691234567'` — the code no longer
invents this number (fixed pass 1), but the seed DATA still points WhatsApp
CTAs at a possibly-real number. Fine for dev; replace or null before launch.

---

# PASS 1 — 2026-07-02 (historical; §8 superseded — viewings + agent dashboard shipped in pass 2)

## 0. ANTHROPIC_API_KEY — one command to switch the AI features on

The three AI edge functions (`ai-generate-listing`, `ai-parse-search`,
`ai-listing-assistant`) are deployed and verified, but the Anthropic key is
not set (I don't create or handle secrets). Until you set it they return a
clean `503 ai_unavailable` and the UI falls back to the non-AI path. Enable:

```bash
supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref xzzzhlwmzotibrxdqmcm
```

(or Dashboard → Edge Functions → Secrets). No redeploy needed. The key never
touches the client bundle.

## 0b. Feature G (price insight) — flagged, NOT shipped

Per your constraint I did not build the price-estimate feature. Before it
ships you need to decide: (a) comparables source (same city + type + ±30% sqft
is my proposal), (b) minimum comparable count before showing anything (I'd say
5), (c) exact disclaimer copy in 8 languages, (d) whether agents can see it on
their own listings. The Zillow-style "estimate, not advice" framing from
CLAUDE.md applies. Say go and I'll build it behind `VITE_FLAG_PRICE_INSIGHT`.

## 0c. GOOGLE_TRANSLATE_KEY is INVALID — auto-translate is down — RESOLVED 2026-08-25

~~Verified live: `translate-property` returns 500 with Google's "API key not
valid". No NEW translations can be produced until you replace the secret.~~

**Resolved by removing the dependency rather than replacing the key.**
`translate-property` now runs on the Anthropic integration the other three AI
functions already use, so `GOOGLE_TRANSLATE_KEY` and `DEEPL_API_KEY` are no
longer read by anything in this project and can be deleted from the secrets.

⚠️ **But it traded one invalid key for another — see §13.** I wrote here that
`ANTHROPIC_API_KEY` was "verified present and working". It was verified
*present* and nothing more: the probe used checks `if (!ANTHROPIC_KEY)`, which
only tests for a non-empty string. The key is in fact **rejected** by the
Anthropic API.

That was the right trade regardless of the broken key: neither Google nor
DeepL takes an instruction, and this catalogue is full of text they get
wrong — "Apartament 2+1 në **Bllok**" (a Tirana neighbourhood) translated to
"in Block", plus the `2+1` room notation, m2 values and bullet structure all
open to reformatting. A prompted model can be told to leave them alone.

Still outstanding, and not something I can do: nothing. No key needs creating
or rotating for translation to work.

## 0d. Test account created for verification (dev DB)

To verify authenticated flows end-to-end I created a confirmed test user
directly in GoTrue: `claude-test@shtepia.dev` / `TestPass!2026` (role: agent,
"FHO Test Agency") plus one test conversation with one message against the
Blloku listing. Delete the user in Dashboard → Authentication when done
(cascades the profile), or keep it as a QA account. Flagging because it's
your data, not mine.

## 1. Supabase project auto-pause (infra / billing)

The project was **paused (INACTIVE)** when I started — the whole backend was
down. I restored it (non-destructive). On the free tier it will pause again
after ~7 days of inactivity. Options:
- Upgrade the project to Pro, **or**
- accept that a dormant app goes down and needs a manual restore.

## 2. Apple Sign-In — configuration checklist (your consoles)

The web app now has an Apple button calling `signInWithProvider('apple')`.
Until you configure the provider it shows a clean "provider not configured"
error. To enable:

1. **Apple Developer console** (paid account required):
   - Create an **App ID** (e.g. `me.shtepia.app`) with "Sign In with Apple".
   - Create a **Services ID** (e.g. `me.shtepia.web`) — this is your web
     `client_id`. Enable "Sign In with Apple" on it.
   - Under the Services ID, set the **Return URL** to
     `https://xzzzhlwmzotibrxdqmcm.supabase.co/auth/v1/callback`.
   - Create a **Sign In with Apple key** (.p8 file), note Key ID + Team ID.
2. **Supabase Dashboard → Authentication → Providers → Apple**:
   - Enable, enter Services ID as Client ID, and generate/paste the client
     secret (Supabase generates it from Team ID + Key ID + .p8 contents).
3. No code changes required afterwards.

## 3. LinkedIn Sign-In — configuration checklist

Button calls `signInWithProvider('linkedin_oidc')` (the current provider id;
the old `linkedin` provider is deprecated).

Re-checked live 2026-10-28: `/auth/v1/settings` still says
`linkedin_oidc: false`. The app side needs no change: both apps show the
button, the phone says "not available" instead of failing while it is off,
and `handle_new_user` reads the name and photo LinkedIn sends (`full_name`/
`name`, `avatar_url`).

1. **LinkedIn Developer portal** (https://www.linkedin.com/developers/apps):
   - The app must belong to a **LinkedIn Page** (a company page, e.g.
     "Shtëpia.ime" or Future Home Orange). Create the page first if there is
     none; its admin confirms the app.
   - Create an app, request the **"Sign In with LinkedIn using OpenID
     Connect"** product (self-serve, granted at once). The Auth tab should
     then list the scopes `openid`, `profile`, `email`.
   - Add redirect URL:
     `https://xzzzhlwmzotibrxdqmcm.supabase.co/auth/v1/callback`.
   - Copy Client ID + Client Secret.
2. **Supabase Dashboard → Authentication → Providers → LinkedIn (OIDC)**:
   - Enable and paste Client ID + Secret.
3. No code changes required afterwards.

## 4. Redirect URLs for production (all OAuth providers)

`Authentication → URL Configuration` currently must contain your dev origin
(`http://localhost:5173`) for Google to work locally. Before launch, add your
production domain to **Site URL / Redirect URLs**, or OAuth will bounce users
to localhost.

## 5. Draft listings skip validation (product decision)

"Save Draft" intentionally bypasses validation, so a draft can be saved with
no title (it becomes an empty-titled row). If you want minimum-viable drafts
(e.g. title required), say the word and I'll add it.

## 6. `properties` visibility policy (product decision, already tightened)

I changed the SELECT policy from "everyone sees every row (incl. drafts +
contact info)" to "everyone sees `active`; owners/agents see their own".
If you intended drafts to be publicly visible (e.g. for admin tooling),
this needs revisiting — but the old policy leaked contact phone/email of
unpublished listings.

## 7. Role vocabulary: `buyer` vs `client`

The DB default is `'buyer'`, the signup form writes `'client'`, and code
accepts both. Works, but pick one eventually and migrate the data
(1-line SQL) + the signup constant. I did **not** unify it because existing
rows may carry either value and it's a naming call.

## 8. Viewings & agent dashboard are unbuilt features

Schema for `viewings` exists (and now has RLS), but there is no booking UI —
"Request a viewing" just navigates to search. Agent dashboard is a
placeholder. Both need product definitions before building.

## 9. Test artifacts at repo root

`test-*.cjs` scripts and `test-*.png` screenshots at the root look like
one-off Puppeteer experiments. I left them untouched — delete or move to a
`scripts/` folder if unneeded.

## 10. Leaked-password protection (1-click dashboard toggle)

Supabase advisor: HaveIBeenPwned password screening is disabled. Enable it at
Dashboard → Authentication → Providers → Email → "Prevent use of leaked
passwords". Not something I can toggle via the API.

## 11. Hybrid repo (Expo app + Vite app)

`app/`, `components/`, `data/` etc. belong to the older Expo RN app;
`src/` is the live Vite web app. CLAUDE.md still documents only the Expo app.
Decide whether the Expo app is still a target; if not, extracting the web app
into its own repo (or deleting the Expo tree) would remove ~30 dependencies
and a lot of confusion. Not done — too destructive to decide unilaterally.

---

## ═══ MOBILE PARITY PASS — 2026-08-18 ═══

Two items from the design-handoff phase list were **not built**, because each
contradicted a decision already recorded in this repo.

**Both resolved by the owner on 2026-08-18: keep the price inputs as they are,
drop trending neighborhoods.** Neither is open any more; they're kept here so
the next person to read the handoff doesn't re-raise them as gaps.

### MP-A. Dual-thumb price slider (filter sheet)

The handoff asks for a dual-thumb range slider. Web's `Search.jsx` uses two
plain number inputs (`.range-inputs`), and mobile's filter sheet already
matches that. Building the slider on mobile only would put the two apps on
different controls for the same filter, against CLAUDE.md's "web is the design
source of truth".

**RESOLVED 2026-08-18 — no slider, on either app.** The number inputs stay.
They also express "min set, max unbounded" cleanly, which a two-thumb slider
can't without an extra "no max" affordance. The handoff item is closed, not
deferred.

### MP-B. "Trending neighborhoods" on Home

The handoff asks for this section on mobile. `Home.jsx:94` says it was
*removed from web per owner request on 2026-07-14*, with the CSS and i18n
keys deliberately retained "for easy restore". Adding it to mobile would
re-introduce something you killed three weeks earlier.

**RESOLVED 2026-08-18 — dropped for good, on both apps.** The 2026-07-14
removal stands and mobile never gets the section. Note the now-dead
`home.css` rules and `home.neighborhoods` i18n keys are still in the tree,
kept back when the removal was thought to be reversible; they're safe to
delete whenever someone is next in those files.

### Also worth knowing

- **`listing/new` is now the create entry point.** The tab-bar "+" and My
  Listings' "New Listing" pill both point at the wizard. `listing/create`
  (the single-scroll form) is untouched and still reachable by route — say
  the word once the wizard has taken a real submission and it can go.
- **Password reset on mobile completes on web.** `resetPassword` omits
  `redirectTo`, so Supabase uses the project Site URL. There is no in-app
  recovery screen and no deep link registered for one; adding those is the
  only way to keep the flow inside the app.

---

## ═══ GOOGLE OAUTH REDIRECT CONFIGURATION — 2026-08-18 ═══

Supersedes §4 above, which only covered localhost from before the production
Vercel deploy existed. App code is verified correct (unchanged since Pass 6/7
audits) — everything below is dashboard-only, in two consoles I don't have
access to. Live-verified via direct `curl` against Supabase's `/authorize`
endpoint: the Google provider is enabled, has a real `client_id`
(`1086087149243-ml0312i5dj6gjcjm6fpmops98pv17t24.apps.googleusercontent.com`),
and correctly forwards the fixed Supabase callback below to Google.

**The chain:** `App → Supabase /authorize → Google → Supabase /auth/v1/callback → app's /auth/callback`

### Google Cloud Console → your OAuth client → Authorized redirect URIs

Needs **exactly one** entry (this is Supabase's own fixed callback — the
same for every environment, not the app's URL):

```
https://xzzzhlwmzotibrxdqmcm.supabase.co/auth/v1/callback
```

Not the Vercel URL, not localhost, no trailing slash. If this is wrong,
Google rejects the request with `Error 400: redirect_uri_mismatch` before
your app is ever involved — the app's `/auth/callback` route is not the
cause of that error.

### Supabase Dashboard → Authentication → URL Configuration

**Redirect URLs** (allow-list) needs both:
```
http://localhost:5173/auth/callback
https://real-estate-app-my-self-f307.vercel.app/auth/callback
```

**Site URL** should be the production domain before launch:
```
https://real-estate-app-my-self-f307.vercel.app
```

These are exactly the values the code sends — confirmed by hitting
`/auth/v1/authorize?provider=google&redirect_to=...` directly for both the
localhost and production values; both are accepted at the initiate step.
Whether they're actually on this allow-list can only be confirmed by
completing a real sign-in (Supabase validates the allow-list on the final
redirect back, after Google's leg completes) — not something I can do
myself; I don't authenticate with real credentials, including for testing.

### Diagnosing which side is still wrong (if it still fails after the above)

Open the production site, click **Continue with Google**:
- `Error 400: redirect_uri_mismatch` → Google Cloud Console's redirect URI
  is still wrong.
- Reaches the Google account picker, then bounces back to the login page →
  Google Cloud is fine; Supabase's redirect allow-list is the remaining
  piece.
- Lands back in the app signed in → fixed.

### Mobile (Expo Go) uses a different redirect URI — not these two

Native `signInWithProvider` (`contexts/auth-context.tsx`) never sends the
web callback. It computes its own via `Linking.createURL('auth/callback')`
at runtime — `exp://192.168.0.8:8081/--/auth/callback` under Expo Go on this
LAN, or `shtepia-ime://auth/callback` in a real installed build — and
exchanges the code inline after the in-app browser session closes, with no
shared callback screen between platforms. Nothing to add to either dashboard
list above for this to work; it's a separate flow by design, already
verified correct in code.

## 12. "Gjenero me AI" (Feature A, AI listing generator) retired — 2026-08-25

Removed at your request, distinct from the translation-bar rework the same
session shipped. This was a different feature from translation and was
never broken by it: `AiTitleButton` (mobile) and `AiListingPanel` (web) wrote
a brand-new Albanian title/description from property facts (city, price,
type, notes) via `ai-generate-listing`; the translation bar (Feature E)
translates existing Albanian text into other languages via
`translate-property`. Neither called the other.

Deleted from the repo: `components/ui/ai-title-button.tsx`,
`src/features/listings/components/AiListingPanel.jsx`, `generateListing()`
from both `lib/ai.ts`/`src/lib/ai.js`, `sanitizeGeneratedListing()` from
`src/lib/aiSchemas.js` plus its 4 dedicated tests (now fully unused — kept
`sanitizeSearchFilters`, still live for Feature B), the `aiListingGenerator`
flag from `src/lib/flags.js`, the `.ai-panel*` CSS block, and the
`ai.panelTitle` / `notesPlaceholder` / `generate` / `generating` /
`regenerate` / `reviewHint` / `errorGeneric` / `generateTitle` /
`titleNeedsFields` locale keys (all 8 languages) — `errorUnavailable` /
`errorRateLimited` are kept, still used by the translation bar.

**Not deleted, only disabled**: `supabase/functions/ai-generate-listing`.
The Supabase tooling available to me exposes deploy/get/list for Edge
Functions but no delete operation, so I stubbed it to `410 Gone` rather than
leave a working, callable AI-generation endpoint with no client reference.
Delete it for real from the Dashboard (Edge Functions) or
`supabase functions delete ai-generate-listing` when convenient.

Two more deployed functions are in the same state — referenced by no client
code, left alone because deleting a deployed function isn't reversible and I
wasn't asked to:
- `translate-description` — an on-the-fly translation fallback, superseded
  by `translate-property`; no code calls it.
- `clerk-link-profile` — left over from the reverted Clerk migration
  (see §11-adjacent history); deployed with `verify_jwt: false`, i.e. an
  unauthenticated public endpoint. Worth prioritizing over the other two.

## 13. ANTHROPIC_API_KEY is INVALID — every AI feature is down — 2026-08-25

**This is the actual reason listing translation does nothing.** Not a code
bug. Confirmed from the edge function's own stderr (`function_logs`), for
both of the owner's real taps on a language button:

```
21:08:46  Anthropic error 401 {"type":"authentication_error",
                               "message":"invalid x-api-key"}
21:08:52  Anthropic error 401 {"type":"authentication_error",
                               "message":"invalid x-api-key"}
```

The whole chain up to that point is healthy, and the evidence rules out every
other link: the `ai_usage` table has matching `translate-property` rows for
both taps, and those rows are only written *after* auth passes and the payload
validates. So the client called, the JWT was accepted, the body parsed, the
target language was valid — and then Anthropic rejected the key.

**What you need to do:** replace the secret. This affects translation
(Feature E) *and* `ai-parse-search` (B) and `ai-listing-assistant` (C), which
share the key — expect those to be silently degraded too.

```bash
supabase secrets set ANTHROPIC_API_KEY=<valid key> --project-ref xzzzhlwmzotibrxdqmcm
```

Or Dashboard → Edge Functions → Secrets. I don't create or rotate keys.

### Why this took log forensics, and what changed so it won't again

The UI mapped *every* 503 to "AI unavailable — write it manually", so a
permanently rejected key was indistinguishable from a transient outage, and
the suggested action (retry) could never work. The edge function was already
returning `upstream_status` in the 503 body; the client was discarding it.

Now: upstream 401/403 classifies as `not_configured` and renders
`ai.translationNotConfigured` ("Translation is not configured on the server.
Contact the administrator.") with **no retry button**, since retrying cannot
help until a secret changes. Locked in by regression tests in
`tests/listingTranslation.test.mjs`.

Related UI fix from the same investigation: selecting a language with no
translation yet used to leave both inputs blank, so a failed translation and
an untranslated language looked identical. The Albanian source now shows as
the placeholder in that state.

## 14. Free translation engine added — no API key required — 2026-08-25

Owner has no budget for Anthropic credits, so translation now works without
them. `translate-property` picks its engine automatically:

| | Engine | Needs | Quality |
|---|---|---|---|
| Preferred | Anthropic `claude-sonnet-5` | valid `ANTHROPIC_API_KEY` | prompted; preserves proper nouns, layout notation, formatting |
| Fallback | MyMemory | nothing — no key, no signup | usable, visibly rougher |

The fallback triggers when the key is absent OR when the upstream rejects it
(401/403), which is the situation described in §13. Add valid credits later
and quality upgrades itself with no code change. A genuine outage (500/529)
still fails loudly rather than silently downgrading.

### The free engine needed protection the prompt gives the paid one

Measured against the live API, not assumed:

```
"Apartament 2+1 modern ne Bllok"
  raw       -> "A modern 2-bedroom apartment on the block"
  protected -> "Apartment 2+1 modern in Bllok"
```

So room notation (`2+1`) and Albanian place names are masked with `%%N%%`
placeholders before translation and restored after. `%%N%%` was chosen by
testing that it survives the engine unchanged, not by taste.

**Over-masking is its own bug, and cost more than under-masking.** Masking
prices produced `"Cmimi 150000 EUR."` -> bare `"Price"`: the engine dropped
the placeholder and the asking price silently vanished. Prices, measurements
and phone numbers survive unmasked and are therefore left alone. When a
placeholder does go missing the line is retried unmasked rather than
published with a hole in it.

One residual weakness, not fixable by masking: short fragments lose context.
`"• 2 Dhoma gjumi"` translates correctly to German and Italian but comes back
as `"• Bedrooms"` in English — the count dropped. This is why the UI labels
free-engine output "Basic translation — check it before publishing" instead
of calling it the same thing as the prompted output.

### Optional: raise the free quota

MyMemory allows ~5k characters/day per calling IP anonymously, and an edge
function shares that IP with others. Setting a secret raises it to ~50k/day
tied to your address:

```bash
supabase secrets set MYMEMORY_EMAIL=<a mailbox you control> --project-ref xzzzhlwmzotibrxdqmcm
```

Not set by anything automatically — I will not put your address into a
third-party service on your behalf.

## 15. SIGNUP IS BROKEN FOR EVERY USER BUT YOU — SMTP — 2026-08-27

**Reproduced live against production**, not inferred. `POST /auth/v1/signup`
with a fresh address returns **500**, and the auth log gives the reason:

```
"Error sending confirmation email"
550 "You can only send testing emails to your own email address
     (jorgo.dhaskali@gmail.com). To send emails to other recipients,
     please verify a domain at resend.com/domains, and change the
     `from` address to an email using this domain."
```

Resend refuses every recipient except the account owner. GoTrue treats an
SMTP failure as fatal and aborts the whole request, so **no account is
created at all** — confirmed: zero rows in `auth.users` for the probe. This
is not "the email is slow" or "check spam". Signup is impossible for
everyone except you.

It also explains the history: `adela`, `ronaldo` and `s.martiri` all signed
up by email successfully *before* custom SMTP was configured, on Supabase's
built-in mailer. Configuring Resend without a verified domain is what broke
it.

### Fix — pick one. The first is free and takes one click.

**A. Turn OFF email confirmation** (free, instant, no domain needed)
Dashboard → Authentication → Providers → Email → disable **Confirm email**.
Signup then completes immediately and returns a session; no mail is sent, so
Resend is never involved. Trade-off: addresses are unverified. Best choice
pre-launch, and reversible the moment a domain exists.

**B. Remove the custom SMTP** (free, keeps verification)
Dashboard → Authentication → Emails → SMTP Settings → disable custom SMTP.
Falls back to Supabase's built-in mailer, which delivers to *any* address —
this is what worked before. Trade-off: roughly 2–4 emails/hour project-wide
and Supabase label it unsuitable for production, so it suits low signup
volume only.

**C. Verify a domain in Resend** (costs money — the real production answer)
resend.com/domains, add SPF/DKIM, then change the `from` address off
`onboarding@resend.dev`. Do this before real launch regardless.

I cannot do any of these: they are dashboard settings, and I do not change
another party's auth configuration on my own initiative.

### What was fixed in code

The app now works correctly **whichever option you choose**, which it did
not before:

- **`needsConfirmation` is now derived from the response, not assumed.** On
  success the form used to send *everyone* to the 6-digit code screen. With
  option A that strands a registered, already-signed-in user waiting for a
  mail that is never sent. `signUp` now reports whether Supabase returned a
  session, and the form redirects instead of asking for a code.
- **The SMTP failure no longer reads as "try again".** It fell through to
  `errors.generic` ("Something went wrong. Try again.") — advice that can
  never succeed. It now maps to `errors.emailSendFailed`, which names it as
  a server configuration problem.
- **Duplicate signup requests are actually prevented.** The submit button was
  disabled while loading, but the password inputs were not and both call
  `handleAuth` on Enter — holding Enter fired a second signup over the first.
  Both platforms now guard on re-entry.
- Two real Supabase texts that matched no pattern are mapped: `Unable to
  validate email address` and `Password should be at least`.

## 16. Security audit — two real bugs found and fixed — 2026-08-27

Full cross-user penetration test against production with two throwaway
accounts (created, attacked with, deleted). **24/24 authorization checks
passed** — RLS is genuinely sound. Attempts that were correctly denied:
modifying another user's profile, self-promoting to agent via a direct
`profiles.role` UPDATE (403), inserting a favourite with a spoofed
`user_id` (403), reading/deleting another user's favourites, editing or
deleting someone else's property, creating a property with a spoofed
`owner_id` (403), bulk-reading seven user-owned tables, and every anon
read of private tables. Anon sees exactly 7 profile rows = exactly the 7
agents; all 11 buyer profiles stay private, and column grants expose only
`id, full_name, avatar_url, agency_name, phone` (`role`, `bio`, `email`,
`preferred_language`, `created_at` all denied).

`claim_role` rejected `admin`, `super_admin`, `superuser`, `service_role`
and a SQL-injection payload (all 400), and rejected anon (401).

### Bug 1 — video upload was impossible, and it broke publishing

`property-images` allowed image MIME types only, capped at 10MB. Both
listing forms upload the optional tour video into that same bucket, and
`lib/upload.ts` accepts MP4/MOV up to 50MB. Verified live:

```
video/mp4  -> 415 invalid_mime_type
image/jpeg -> 200   (control, same bucket, same auth)
```

Because both forms treat photos+video as one all-or-nothing unit, a
failed video **rolled back the photos and aborted the whole publish** —
so any agent attaching a video simply could not create a listing. Fixed
by aligning the bucket to the contract the client already enforces:
added `video/mp4` + `video/quicktime`, raised the limit to 50MB. The
allowlist stays restrictive — `application/x-msdownload`, `text/html`,
`application/javascript` and `application/pdf` are all still rejected
(400, re-verified after the change).

### Bug 2 — nobody could delete their own files (storage leak)

`storage.objects` had INSERT, UPDATE and DELETE policies for both
buckets but **no SELECT policy at all**. Storage resolves the object row
before deleting it, so an owner deleting their own file got 403 "Access
denied" and the bulk-remove API returned `200 []` — a silent no-op.

Two consequences: an agent could not remove a photo from their own
listing, and `removeUploadedImages()` — the rollback both forms run when
the properties INSERT fails after photos are uploaded — never deleted
anything, leaking the images permanently on every failed publish.

Fixed in `20260827215959_add_storage_select_policies.sql`, scoped to the
caller's own folder. This grants no new read access in practice (both
buckets are already `public = true`, so objects are fetchable via their
CDN URL regardless); it only lets a user enumerate, and therefore delete,
their own objects. Re-verified after the change: owner delete removed 2
objects, while user A still deletes 0 of B's files and sees 0 files in
B's folder.

No new security advisories were introduced.


## 17. Auth email and sign-in settings: what only the owner can do — 2026-10-26

Code side done in AUDIT.md Pass 20. Verified live today: Confirm email is
**off** (`mailer_autoconfirm: true`) and a reset email to our own test
account fails with **500 "Error sending recovery email"**, so forgot-password
and email-code sign-in fail for everyone. No secret belongs in chat or in
this repo; every value below is typed into the provider's own page.

**Order matters.** Turning Confirm email back on before mail works would make
sign-up impossible again (§15). So: 1 → 2 → 3 → test → 4.

1. **A domain.** Buy one you control (e.g. a `.al` or `.com`); the same
   domain later serves the website, Google branding and the app links.
2. **Transactional email: keep Resend** (already wired into Supabase, free
   tier 3,000/month, 100/day, fine for beta). Alternatives if you prefer:
   Postmark (best inbox reputation, paid from the start), Brevo (EU-based,
   free 300/day), Amazon SES (cheapest at volume, more setup). No account is
   created or paid for without you.
   - Resend → Domains → Add `mail.<your-domain>` (a subdomain keeps it apart
     from any mailbox you use on the main domain).
   - Add **exactly** the DNS records Resend shows (SPF TXT on
     `send.mail.<domain>`, the bounce MX, DKIM TXT `resend._domainkey…`).
     Do not invent or retype values; copy them. If the domain already has an
     SPF record, merge, never add a second one.
   - DMARC: TXT on `_dmarc.<your-domain>` starting with `v=DMARC1; p=none;
     rua=mailto:<an address you read>`; move to `p=quarantine` only after a
     few weeks of reports showing only Resend and your own mail.
   - Wait for Resend to show the domain **Verified** (not just "records
     added").
3. **Supabase → Authentication → Emails → SMTP Settings**: host
   `smtp.resend.com`, port `465` (or `587`), username `resend`, password = a
   Resend API key with sending access only (paste it there, nowhere else),
   sender `no-reply@mail.<your-domain>`, sender name `Shtëpia.ime`.
   Then **Authentication → Rate limits**: emails per hour to what Resend
   allows (e.g. 30–100, not the 2 of the built-in mailer).
4. **Templates and notices** (Authentication → Emails): paste the four files
   in `supabase/templates/` (confirmation, recovery, magic link, email
   change) with the subjects in `supabase/config.toml`, and switch on
   Security notifications → *Password changed* with
   `password_changed_notification.html`. The new links need step 5.
5. **URL Configuration**: Site URL = the live website's address (today the
   Vercel production URL; later your domain). Redirect URLs must include
   `<site>/auth/callback`, `<site>/profile`, `<site>/auth/confirm`,
   `shtepia-ime://auth/callback`, and `http://localhost:5173/**` for
   development. No localhost as the Site URL.
6. **Then turn Confirm email back on** (Providers → Email). Also there:
   **Secure password change** on, **Minimum password length 8** (the apps
   already ask for 8), **Leaked password protection** on (rejects breached
   passwords; the apps explain the refusal).
7. **Optional, recommended before launch:** CAPTCHA (Turnstile, free) on
   sign-up and reset; needs a small app change I can make once you have the
   site key.
8. **Test together:** give me two addresses you own (one Gmail, one
   Outlook/other). I send one confirmation and one reset to each, and report
   arrival, folder, and the SPF/DKIM/DMARC results from the message headers
   — separately from "Supabase accepted it".

## 18. Foldable phones: hinge skipped, no real-device test — 2026-10-27

Owner answers (AUDIT.md Pass 22):

- **Hinge detection: skipped.** No new library for the Surface Duo hinge or a
  half-folded Fold. The Duo stopped getting updates in 2023, and a fully open
  Fold already gets the tablet layouts. Revisit only if a real user reports
  content under the fold.
- **Real-device test: not available.** The owner has no foldable phone, and
  this laptop has no Android emulator (installing one means accepting Google's
  SDK licence). Foldable support is therefore verified in the browser at
  280, 344, 360×380, 690, 829 and 1114 wide. Tests X34, X37 and X38 cover
  overflow and state across fold and unfold. If a foldable becomes
  available, run the three checks listed at the end of Pass 22.

## 19. Email login: Gmail until there is a domain — 2026-11-08

Owner decision. Login codes are to go through a dedicated Gmail account over
Supabase SMTP (steps in `docs/EMAIL_LOGIN_SETUP.md`), replacing Resend without
a verified domain. Supabase keeps generating and checking the codes: no second
code system. The app opens on email and password, with the emailed code one tap
away: the owner tried an email-first screen the same day and chose to keep the
password as the default. Per-code wrong-guess limits exist only in the app, because
Supabase has no per-code limit and clients can call its verify endpoint
directly; the server-side limit is per IP (Token verifications). Delivery
events, bounce webhooks and SPF/DKIM/DMARC on our own name wait for a domain.

## 20. Public profile from the chat: one database function to approve — 2026-11-11

Tapping the photo or name in a chat opens that person's profile
(`app/user/[id].tsx`, also what `/agent/<id>` now shows): agent or client,
phone, an agent's office, and every active listing they publish. Client
profiles are private in the database, so the page reads them through
`public_profile()` (migration `20261111230117_public_profile.sql`), the same
kind of narrow function as `listing_publisher()`. It answers only for an agent,
yourself, someone you share a conversation with, or a client with an active
listing, and returns only name, photo (not for the listing-only case), phone,
office (agents only) and the active-listing count. No table policy changes.

**Applied live 2026-11-12 on the owner's OK** (migration version
20261111230117). `supabase/tests/rls_public_profile.sql` passed 16/16 against
the live function, inside a transaction that is always rolled back; nothing
was left behind. The app's fallback to reading `profiles` directly (for a
database without the function, code PGRST202) stays harmless and can be
removed later.

Listings on a profile are matched by `owner_id` or `agent_id` (all three live
listings today are client-published, with no `agent_id`, which the old agent
page missed) and only `status = 'active'`: drafts, paused, sold and rented stay
off, as on every other public list.

## 21. Chats are text only; reports and blocks tightened — 2026-11-14 (owner)

Owner: the chat composer is a text box and Send, nothing else. The paperclip,
the Photo / Document menu and all sending code are removed. Files sent before
(the feature lived 2026-11-13 to 2026-11-14) still show in their bubbles, so
history stays whole; the private `message-attachments` bucket and
`messages.attachment` stay for them. To bring sending back, restore it from
commit 17e7c18.

Same request, applied live as migration `20261114154750_chat_safety`
(test `supabase/tests/rls_chat_safety.sql`, 14/14, rolled back):
- Reporting a person has its own reasons (inappropriate behaviour, spam, fake
  account, fraud, harassment, other); a report from a chat records the
  conversation, which must be the reporter's own and name its other
  participant. Listing reports keep the listing reasons. Duplicates stay
  refused (one open report per reporter and target).
- A block now stops messages both ways (before, the blocker could still write
  through the API) and stops new conversations between the two, about any
  listing. The block checks answer only about the caller, so nobody can learn
  whether two others blocked each other.
- Blocked people are listed under Profile → Blocked users, with Unblock.

## 22. Greek and Turkish removed; 8 languages — 2026-11-30 (owner)

- The owner removed Greek (el) and Turkish (tr) after the Phase 1 audit found
  them half-supported (AUDIT.md Pass 43, P1-02): the database, the listing
  translator and push texts accept 8 languages, so choosing Greek or Turkish
  silently failed to save to the account and listings never translated.
- The apps and the website offer sq, en, de, it, es, pl, ru, fr again.
  `tests/languagesMatchDatabase.test.mjs` fails if a language is offered that
  the database or `translate-property` does not accept.
- Anyone who had Greek or Turkish saved on a device falls back to Albanian;
  a `?lang=el` / `?lang=tr` link is ignored. No database change was needed:
  the database never accepted el/tr, so no account holds them.

## 23. Email code at sign-up; Google, LinkedIn and Apple without one — 2026-12-05 (owner)

- **Confirm email is ON** in production again (owner, 2026-12-05, verified:
  `GET /auth/v1/settings` → `mailer_autoconfirm: false`). A test sign-up's
  mail reached the owner's Gmail at once, but the owner is a project member,
  whom even Supabase's built-in mailer serves: delivery to strangers is only
  proven once the sender is the custom SMTP address (check the From line).
- **Email/password sign-up confirms with the 6-digit code only.** The sign-up
  and password-reset emails no longer carry a link (`supabase/templates/`,
  enforced by `tests/authEmailTemplates.test.mjs`): the link opened the
  website rather than the app waiting for the code. Supabase gives no session
  until the code is verified, so the server already refuses every write from
  an unconfirmed account; no RLS change was needed.
- **Google, LinkedIn and (later) Apple get no extra email code.** Considered
  and declined by the owner: the provider has already proved the address, and
  a second step costs sign-ups. A future change would need a profile flag set
  only from a code-verified session plus restrictive write policies.
- Accounts created while confirmation was off (8 by email) are left as they
  are; nothing was modified.
- **Owner step:** paste `confirmation.html`, `recovery.html` and
  `magic_link.html` into Authentication → Emails → Templates (subjects in
  `supabase/config.toml`), and set the email code expiry to 600 seconds.
