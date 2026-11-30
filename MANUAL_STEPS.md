# Manual steps: things only the owner can do

Claude never types passwords, API keys or verification codes, never upgrades a
plan and never restores or pauses a project on the owner's behalf. Each step
below says what to do, why, and how to tell Claude it is done. Reply with the
step number (for example "M0.2 done").

Status legend: **WAITING** (on the owner), **DONE** (confirmed by the owner,
date given), **NOT NEEDED**.

---

## Phase 0: safety setup (opened 2026-11-30)

### M0.1 Turn on Leaked Password Protection: WAITING (blocked on a plan decision)

Why: Supabase's security advisor flags it. It rejects passwords that appear in
known breach lists (HaveIBeenPwned) when people sign up or change password.

Catch: **this setting needs the Supabase Pro plan.** On the Free plan the
switch is greyed out. So this step is really "decide on Pro" (also open as L21
in `docs/BACKUP_AND_ROLLBACK.md`). Pro also brings daily backups.

How, once on Pro:
1. Dashboard → project `xzzzhlwmzotibrxdqmcm` → Authentication → Sign In / Providers
   (or Authentication → Policies, depending on the dashboard version) → Email.
2. Turn on **Prevent use of leaked passwords**. Save.

Tell Claude: "M0.1 done" or "M0.1 staying on Free for now".

### M0.2 Restore the paused staging project: DONE 2026-11-30

The owner said "Yes, restore it"; Claude started the restore through the Supabase
connector. `.env.staging` now exists (git-ignored) with the staging URL, its
public anon key, and `STAGING_TEST_PASSWORD` for the three fake logins
(`demo@local.test`, `agent@local.test` = agents, `buyer@local.test` = client).
Run the app against staging with `npm run expo:staging`. The original
instructions are kept below.

#### (original)

Staging = `ronznvwqnamlygqghybu` (named `@jorgo03/real-estate-app-ed500f91`,
region eu-west-1). Checked 2026-11-30: status **INACTIVE** (paused). Nothing in
Phase 0 that touches staging can start until it is active.

How:
1. Dashboard → open project `ronznvwqnamlygqghybu` → **Restore project**.
   It takes a few minutes.
2. Free plan allows 2 active projects per organisation. Production plus
   staging is exactly 2, so this should work; if the dashboard refuses, tell
   Claude what it says.
3. Copy that project's **anon / publishable** key (Project Settings → API Keys)
   into a new file `.env.staging` in the repo folder, using
   `.env.staging.example` as the template. Only the anon key: never the
   service_role key. The file is git-ignored. Do not paste the key into chat.

Note: a free project pauses again after about a week without traffic. If
staging goes quiet, it will need restoring again.

Tell Claude: "M0.2 done".

### M0.3 Take a production backup: REPORTED DONE 2026-11-30, location not confirmed

The owner replied "Backup done". Claude found no `backups/` folder in the repo and
no `roles.sql` / `schema.sql` / `data.sql` from the last two days under the user
folder. Tell Claude where the files are (or the dashboard backup time) before
any production change in Phase 2.

#### (original)

Why: before any later phase changes production, a copy must exist. On the
Free plan Supabase keeps **no** backups for you, and no plan backs up the
**storage files** (listing photos, avatars). See `docs/BACKUP_AND_ROLLBACK.md`.

Needs: Docker Desktop running (`supabase db dump` runs `pg_dump` in a
container), and the production database password (Dashboard → Project
Settings → Database). You type the password yourself when asked.

Run in PowerShell from the repo folder (the date is filled in for you):

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref xzzzhlwmzotibrxdqmcm
```

```powershell
$d = "backups/$(Get-Date -Format yyyy-MM-dd)"; New-Item -ItemType Directory -Force $d
```

```powershell
npx supabase db dump --linked -f "$d/roles.sql" --role-only
```

```powershell
npx supabase db dump --linked -f "$d/schema.sql"
```

```powershell
npx supabase db dump --linked -f "$d/data.sql" --use-copy --data-only
```

Run all of them in the same PowerShell window (the last three use `$d`).

Check: the folder `backups/YYYY-MM-DD/` now has three files, and
`schema.sql` and `data.sql` are not empty. `backups/` is git-ignored: the dump
contains real users' data, so it must never be committed or uploaded
anywhere public. Also copy the folder somewhere off this laptop (an encrypted
drive or cloud folder only you can open).

Storage files are **not** in this dump. To also keep the photos, download the
buckets `property-images`, `avatars` and `message-attachments` from
Dashboard → Storage (or skip for now and say so; it is noted as a gap).

Tell Claude: "M0.3 done" (and whether storage files were copied too).

### M0.4 Git rule conflict: DONE 2026-11-30, owner chose "commit only, no push"

The Stop hook now only requires changes to be committed; nothing is pushed
without the owner's explicit approval. The original question is kept below.

Two rules clash:

- The older standing rule (2026-10-14), enforced by the Stop hook
  `.claude/hooks/require-pushed.sh`: every turn, commit, push the branch and
  fast-forward `master`.
- The new phase plan: one branch per phase, and **never push to master
  without your approval**.

Claude follows the new plan: Phase 0 is committed on branch
`phase-0-safety-setup` and **not pushed**. The hook will keep asking for a
push. Pick one:

- (a) Change the hook so it only requires the work to be committed (or pushed
  to its own branch), never to master. Claude can make that edit if you say
  "M0.4 change the hook".
- (b) Keep the old rule (push and fast-forward master every turn).

### M0.5 EAS environments and the staging project: WAITING (decision)

Earlier today (2026-11-30), `EXPO_PUBLIC_SUPABASE_URL` was changed in **all
three** EAS environments (development, preview, production) from
`ronznvwqnamlygqghybu` to production `xzzzhlwmzotibrxdqmcm`, because at that
time `ronznvwqnamlygqghybu` was treated as a wrong, paused project. The
`preview` build profile in `eas.json` now uses the `production` environment.

The plan now names `ronznvwqnamlygqghybu` as staging. So installed dev builds
currently talk to **production**. Local runs can use staging with
`npm run expo:staging` (no EAS change needed). If you also want EAS
`development` builds to use staging, Claude would repoint only the
`development` environment's URL and anon key to staging (you paste the anon
key into the EAS dashboard yourself). Say "M0.5 repoint development" or
"M0.5 leave it".

---

### M0.6 Staging secrets (optional, only to test AI / push / email on staging): WAITING

Staging has no Edge Function secrets, so the AI functions answer `ai_unavailable`,
push and email stay off, and payments are off. That is the safe default. To test
them on staging, add the secrets in Dashboard → `ronznvwqnamlygqghybu` → Edge
Functions → Secrets (for example a separate, low-limit `ANTHROPIC_API_KEY`).
Claude never enters keys.

## Still open from earlier sessions (not Phase 0)

- Google Maps keys: blocked because the Google Cloud project has no billing
  account. Needs a billing account on the Google Cloud project (owner only).
