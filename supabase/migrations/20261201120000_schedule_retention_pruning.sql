-- =============================================
-- RUN THE RETENTION CLEAN-UP EVERY NIGHT (AUDIT.md Pass 49, Phase 7)
-- =============================================
--
-- Why: the privacy policy (src/features/legal/content) promises that listing
-- statistics are kept up to 400 days and error reports up to 90 days. The
-- functions that delete older rows exist
--   public.prune_property_activity(retain_days default 400)   20260830162459
--   public.prune_client_errors(keep_days default 90)           20261021004530
-- but nothing ever called them: production's only scheduled jobs were
-- push-dispatch-retry, saved-search-alerts and exchange-rates (cron.job,
-- 2026-12-01). The promise was not kept.
--
-- This schedules both once a night at 03:30 UTC (a quiet hour in Albania).
-- cron.schedule with an existing job name updates that job, so running this
-- again changes nothing. Deletes only rows older than the promised periods.

select cron.schedule(
  'retention-prune',
  '30 3 * * *',
  'select public.prune_property_activity(400); select public.prune_client_errors(90);'
);
