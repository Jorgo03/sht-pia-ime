#!/usr/bin/env bash
# Stop hook: every change must be COMMITTED before Claude finishes a turn.
#
# History: from 2026-10-14 this hook also demanded a push and a fast-forward of
# master every turn. The owner replaced that rule on 2026-11-30 (10-phase plan,
# MANUAL_STEPS M0.4): one branch per phase, commit only, and never push to
# master (or anywhere) without the owner's explicit approval. So this hook now
# checks only that the working tree has no uncommitted, non-ignored changes.
# It commits nothing itself: the commit message stays deliberate.

input=$(cat)
cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
branch=$(git symbolic-ref --quiet --short HEAD) || exit 0   # detached HEAD: nothing to check

dirty=$(git status --porcelain --untracked-files=normal)
[ -z "$dirty" ] && exit 0

problem="uncommitted changes ($(printf '%s\n' "$dirty" | wc -l | tr -d ' ') files)"

# Already continued once for this: don't loop forever. Tell the user instead.
if printf '%s' "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  printf '{"systemMessage":"Not committed yet: %s on branch %s."}\n' "$problem" "$branch"
  exit 0
fi

printf '{"decision":"block","reason":"The owner wants every change committed. Branch %s has %s. Commit them with a clear message (never commit .env files, backups/ or secrets), then finish. Do NOT push: pushing needs the owner'"'"'s explicit approval."}\n' "$branch" "$problem"
