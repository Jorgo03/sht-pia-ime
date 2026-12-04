# Launch progress: how far Shtëpia.ime is from 100%

Updated 2026-12-04 (evening). One score for the whole launch: 24 items worth 100 points. An item counts only
when it is finished and checked; half-done items count 0. Sources: `PROGRESS.md`, `MANUAL_STEPS.md`,
`AUDIT.md` (Passes 49–51), `PARITY.md`. The visual version is `docs/launch-progress.html`.

```
Whole launch   [███████████░░░░░░░░░]  55%   (55 of 100 points)
Claude's part  [████████████████████] 100%   (55 of 55)
Your part      [░░░░░░░░░░░░░░░░░░░░]   0%   (0 of 45)
```

Done means the code is built, tested and live. What is left is mostly accounts, money and a real
phone, which only you can do.

## Done: 55 points

| # | Item | Points |
|---|---|---|
| 1 | Website live: search, map, listings, agents, mortgage, exchange, beaches, credits | 10 |
| 2 | Phone app: every feature, same as the website | 10 |
| 3 | Database: security rules, roles, staging and production the same | 8 |
| 4 | 8 languages, including the privacy, terms and cookies pages | 5 |
| 5 | Automatic tests: 715 unit tests; website tested at 6 screen widths | 5 |
| 6 | Store rules in the app: delete account, report and block, a privacy policy that matches the app | 5 |
| 7 | Store material drafted: icons, permission texts, privacy forms, listing texts | 4 |
| 8 | Your 20-item bug list fixed and live (2026-12-04) | 3 |
| 9 | Old failing test fixed: automatic checks green again (old site 271 passed, 0 failed) | 1 |
| 10 | Two old database leftovers: already fixed on 2026-11-30, rechecked on production 2026-12-04 | 2 |
| 11 | Website tested in Firefox and Safari's engine (773 passed, 0 failed); the phone app's screens got the same Lighthouse check (all 100 after one colour fix); Lighthouse: accessibility, best practices and SEO 100 (search page 99, then fixed); home page main content in 2.7 s on a slow phone, layout shift 0.01 | 2 |

## Left for Claude: 0 points

Nothing. Next speed gain if wanted: the home page shows its main content at 2.7 s on a slow
phone (Google's "good" is under 2.5 s); pre-rendering the home page would fix it.

## Left for you: 45 points (quickest first)

| # | Item | Points | How | Cost |
|---|---|---|---|---|
| 12 | Delete the 3 photos of the deleted listing | 1 | `MANUAL_STEPS.md` M11.1 (5 minutes) | free |
| 13 | Sign-in return addresses in Supabase | 2 | `MANUAL_STEPS.md` M10.2 (10 minutes) | free |
| 14 | Name a moderator (the person who handles reports) | 2 | Tell Claude whose account; Claude adds it after "approve prod" | free |
| 15 | A demo account for the store reviewers | 1 | Say yes; Claude creates it after your OK | free |
| 16 | A working Anthropic key (AI translation and assistant) | 3 | The last check found the key rejected (401). New key in Supabase → Edge Functions → Secrets | pay per use |
| 17 | Email sending (SMTP), then turn on "Confirm email" | 5 | A provider such as Resend or Brevo plus your domain; strangers get no sign-up code until then | free tier exists |
| 18 | Your own domain, then app links | 4 | Buy the domain, add it in Vercel, then `MANUAL_STEPS.md` M10.1 | about €10–15 a year |
| 19 | Google Maps on Android | 3 | Add billing to the Google Cloud project; without it the map is blank in Android store builds | free monthly credit |
| 20 | Supabase Pro: daily backups, no sleeping, leaked-password check | 5 | Upgrade, then `MANUAL_STEPS.md` M0.1 | about $25 a month |
| 21 | Apple Developer account, then Sign in with Apple | 5 | Apple requires it because the app offers Google sign-in | $99 a year |
| 22 | Test on a real iPhone and a real Android phone | 6 | The checklist at the end of `PARITY.md` and `docs/DEVICE_CHECKLIST.md` | free |
| 23 | Store builds (EAS) and store screenshots | 4 | You log in to EAS; Claude prepares the builds | free |
| 24 | Submit to Google Play and the App Store | 4 | Play developer account, then send both for review | $25 once (Google) |

## Not counted

- Prices shown in € and Lek side by side (FutureHome style): started, not finished; build it only if
  you want it.
- Payments (promotions, agency plans): decided, but the payment provider and prices are still open.
- After-launch work (Phase 9).

Update this file when an item is finished: move it to Done and change the three bars.
