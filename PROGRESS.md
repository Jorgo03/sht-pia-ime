# Progress: the 10-phase launch plan

One phase at a time. Each phase has its own branch `phase-N-short-name` and
stops for the owner's written approval ("approve phase N") before the next
starts. Production Supabase (`xzzzhlwmzotibrxdqmcm`) is changed only after the
owner writes "approve prod" for that specific change. Staging is
`ronznvwqnamlygqghybu`. Owner-only steps: `MANUAL_STEPS.md`. Findings and
evidence: `AUDIT.md` (Pass 42 onward).

| Phase | Name | Branch | Status | Started | Finished | Commits |
|---|---|---|---|---|---|---|
| 0 | Safety setup | `phase-0-safety-setup` | DONE: owner wrote "approve phase 0" | 2026-11-30 | 2026-11-30 | f339299, b931eff, c432823, 77af92b + this pass (local, not pushed) |
| 1 | Full read-only audit | `phase-1-audit` | DONE, approved by the owner 2026-12-01 | 2026-11-30 | 2026-11-30 | see git log; AUDIT.md Pass 43 |
| 2 | Critical security fixes | `phase-2-security` | DONE; applied to production 2026-11-30 after "approve prod" (AUDIT Pass 45) | 2026-11-30 | 2026-12-01 | 001ee5d |
| 3 | Crash fixes | `phase-3-crashes` | DONE (P1-04, P1-05); P1-03 = owner decision | 2026-12-01 | 2026-12-01 | 194bcd5, e3daa66 |
| 4 | Finish auth | | BLOCKED on owner: SMTP (Confirm email), Apple Developer account, LinkedIn test | | | |
| 5 | Workflows end to end | `phase-5-workflows` | DONE on staging: RLS matrix 51/51, avatar 9/9, lifecycle 17/17; on-device run still open | 2026-12-01 | 2026-12-01 | this commit |
| 6 | Website/app parity + i18n | `fix-remove-greek-turkish` | DONE: Greek/Turkish removed; website/ ↔ app parity checked feature by feature, no gaps (AUDIT Pass 48); approved by the owner 2026-12-01 | 2026-11-30 | | ebd23ae |
| 7 | Launch prerequisites | `phase-7-launch` | DONE (Claude part): config, icons, permissions, deletion checked; privacy policy corrected; retention clean-up scheduled on staging and production (approved); store privacy-form drafts. Owner items listed in AUDIT Pass 49 | 2026-12-01 | 2026-12-01 | this commit |
| 10 | Platform parity (owner spec 2026-12-01) | `phase-10-parity` | IN PROGRESS: PARITY.md, web widths tested, app links + redirect URLs written up (owner steps M10.1, M10.2), SEO fix proposed and waiting for a decision; phone cells need the owner's devices | 2026-12-01 | | this commit |
| 8 | Store submission prep | | not started | | | |
| 9 | After launch | | not started | | | |

## Phase 0 checklist

| # | Task | Status | Evidence |
|---|---|---|---|
| 0.1 | Tracking files: `PROGRESS.md`, `MANUAL_STEPS.md`, `AUDIT.md` Pass 42 | DONE 2026-11-30 | this commit |
| 0.2 | Owner steps listed: leaked-password protection, restore staging, prod backup | DONE (listed); owner action WAITING | `MANUAL_STEPS.md` M0.1–M0.3 |
| 0.3 | `backups/` git-ignored | DONE 2026-11-30 | `.gitignore`; `git check-ignore backups/x` matches |
| 0.4 | Production backup exists in `backups/YYYY-MM-DD/` | Owner reported "Backup done" 2026-11-30; NOT verified by Claude: no `backups/` folder in the repo and no dump files found under the user folder. Location still to be confirmed before any production change (Phase 2) | MANUAL_STEPS M0.3 |
| 0.5 | Staging restored | DONE 2026-11-30 (restored through the Supabase connector at the owner's request) | `get_project`: ACTIVE after COMING_UP |
| 0.6 | All repo migrations applied to staging (failures logged as findings) | DONE 2026-11-30: 76/76 applied, 0 failed, recorded under their repo versions; plus the new 20261130230000 (P0-D7..D9) = 77 | `supabase_migrations.schema_migrations` count 77 |
| 0.7 | All edge functions deployed to staging | DONE 2026-11-30: 12/12, each answered a smoke call as designed | AUDIT.md Pass 42 table |
| 0.8 | Safe fake data seeded on staging | DONE 2026-11-30: 3 fake logins (`@local.test`), 12 listings, favourites, activity; 61 cities (73 location rows). Password in `.env.staging` only | SQL counts in AUDIT.md |
| 0.9 | Production schema vs repo migrations: drift listed | DONE 2026-11-30, catalog level: columns, constraints, indexes, policies, function bodies, grants, triggers, buckets, cron, realtime compared staging vs production | `AUDIT.md` Pass 42 |
| 0.10 | App switchable to staging: `.env.staging` (ignored) + `.env.staging.example` + `npm run expo:staging` | DONE 2026-11-30: API checked (anon read, RLS, sign-in, user reads); website run against staging shows the 12 fake listings; phone-app env check names staging; on-device run not done (no device) | `scripts/with-env-file.cjs` |
| 0.11 | Git rule: Stop hook changed to commit-only (owner decision M0.4) | DONE 2026-11-30 | `.claude/hooks/require-pushed.sh` |

Done when: backup exists, staging mirrors the production schema, the app runs
against staging.

## Phase 1 summary (2026-11-30)

Read-only. AUDIT.md Pass 43: 0 Critical; 1 High (P1-01 Confirm email off, owner/SMTP); 4 Medium (P1-02 Greek/Turkish not accepted by the database, P1-03 Expo web build crashes, P1-05 Expo 58.1 patch level, P1-07 no moderators); 3 Low (P1-04, P1-06, P1-08); 2 Info. Checks: lint 0 errors, tsc clean, unit 670/670, website build ok, website e2e 92/92, expo-doctor 19/20, npm audit 4 moderate (0 high).
