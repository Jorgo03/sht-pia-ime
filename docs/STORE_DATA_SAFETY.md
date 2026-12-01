# Store privacy forms: draft answers

Draft answers for the **Google Play Data safety** form and the **App Store
privacy labels**, taken from what the app actually does (code and database,
checked 2026-12-01) and matching the privacy policy
(`src/features/legal/content/en.js`, updated 2026-12-01). The owner submits
them in Play Console and App Store Connect; review before submitting.

## General answers

| Question | Answer |
|---|---|
| Is data encrypted in transit? | Yes: every request is HTTPS (Supabase, Vercel, Expo push). |
| Can users ask for their data to be deleted? | Yes. In the app: Profile → Delete account (Edge Function `delete-account`, removes the account, listings, photos, chat files). On the website: Account → Delete account. |
| Is data sold? | No. |
| Is data used for advertising or tracking? | No. No advertising SDK and no tracking cookies. App Store: **no data used to track you**. |
| Is data shared with third parties? | Only with processors acting for the app (Supabase, Vercel, Anthropic, MyMemory, Expo, OpenStreetMap/Google Maps, sign-in providers). For Play this counts as "not shared" when processors only act for the app; check the current Play definition when you submit. |

## Data types

| Data | Collected | Why | Linked to the user | Optional |
|---|---|---|---|---|
| Name | Yes | Account, profile, listings | Yes | Yes (can be left empty) |
| Email address | Yes | Sign-in, account | Yes | No |
| Phone number | Yes | Shown on listings and agent profile so people can call | Yes | Yes |
| Photos | Yes | Listing photos, profile photo, chat photos | Yes | Yes |
| Precise location | **Not stored**. Used once on the phone to centre the map ("near me") | App functionality | No | Yes |
| Property address and map pin | Yes, for listings the user publishes (public) | App functionality | Yes | Part of publishing |
| Messages (in-app chat) | Yes | App functionality | Yes | Yes |
| Other user content (listings, wanted-home requests, saved searches, viewing requests) | Yes | App functionality | Yes | Yes |
| App interactions (listing views, call/message/WhatsApp taps) | Yes, recorded against the listing for its lister's statistics; kept 400 days | Analytics for the lister | Yes when signed in | No |
| Crash logs | Yes, redacted (no email, phone, ids or tokens); kept 90 days | App diagnostics | **No** | No |
| Device or other IDs | Push token (phone apps, only if notifications are allowed) | Push notifications | Yes | Yes |
| Purchase history | Not yet: only once paid plans launch (Paysera). Update this form then. | — | — | — |

## Not collected

Contacts, calendar, health, financial account details, card numbers (they
never reach the app), browsing history, search history outside the app, audio,
video recordings, advertising ID.

## Before submitting

- The privacy policy page must be live with the 2026-12-01 text. The website
  shows it at `/privacy` once this branch is merged and deployed.
- Apple needs a **demo account** for review (an agent and a client account
  with a listing). Use staging-style fake data on production, created by the
  owner, never a real person's account.
