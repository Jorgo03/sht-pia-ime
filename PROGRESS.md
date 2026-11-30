# Progress: the 10-phase launch plan

One phase at a time. Each phase has its own branch `phase-N-short-name` and
stops for the owner's written approval ("approve phase N") before the next
starts. Production Supabase (`xzzzhlwmzotibrxdqmcm`) is changed only after the
owner writes "approve prod" for that specific change. Staging is
`ronznvwqnamlygqghybu`. Owner-only steps: `MANUAL_STEPS.md`. Findings and
evidence: `AUDIT.md` (Pass 42 onward).

| Phase | Name | Branch | Status | Started | Finished | Commits |
|---|---|---|---|---|---|---|
| 0 | Safety setup | `phase-0-safety-setup` | IN PROGRESS: blocked on owner (M0.2, M0.3) | 2026-11-30 | | f339299, b931eff (local, not pushed) |
| 1 | Full read-only audit | | not started | | | |
| 2 | Critical security fixes | | not started | | | |
| 3 | Crash fixes | | not started | | | |
| 4 | Finish auth | | not started | | | |
| 5 | Workflows end to end | | not started | | | |
| 6 | Website/app parity + i18n | | not started | | | |
| 7 | Launch prerequisites | | not started | | | |
| 8 | Store submission prep | | not started | | | |
| 9 | After launch | | not started | | | |

## Phase 0 checklist

| # | Task | Status | Evidence |
|---|---|---|---|
| 0.1 | Tracking files: `PROGRESS.md`, `MANUAL_STEPS.md`, `AUDIT.md` Pass 42 | DONE 2026-11-30 | this commit |
| 0.2 | Owner steps listed: leaked-password protection, restore staging, prod backup | DONE (listed); owner action WAITING | `MANUAL_STEPS.md` M0.1–M0.3 |
| 0.3 | `backups/` git-ignored | DONE 2026-11-30 | `.gitignore`; `git check-ignore backups/x` matches |
| 0.4 | Production backup exists in `backups/YYYY-MM-DD/` | WAITING on owner (M0.3) | |
| 0.5 | Staging restored | WAITING on owner (M0.2) | `list_projects` 2026-11-30: staging `INACTIVE` |
| 0.6 | All repo migrations applied to staging (failures logged as findings) | BLOCKED by 0.5 | |
| 0.7 | All edge functions deployed to staging | BLOCKED by 0.5 | |
| 0.8 | Safe fake data seeded on staging | BLOCKED by 0.5 | |
| 0.9 | Production schema vs repo migrations: drift listed | DONE (object-name level) 2026-11-30; column-level diff after the backup | `AUDIT.md` Pass 42 |
| 0.10 | App switchable to staging: `.env.staging` (ignored) + `.env.staging.example` + `npm run expo:staging` | DONE 2026-11-30 (code); run against staging BLOCKED by 0.5 | `scripts/with-env-file.cjs` |

| 0.11 | Git rule: Stop hook changed to commit-only (owner decision M0.4) | DONE 2026-11-30 | `.claude/hooks/require-pushed.sh` |

Done when: backup exists, staging mirrors the production schema, the app runs
against staging.
