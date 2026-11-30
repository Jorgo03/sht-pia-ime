-- =============================================
-- PROJECT ADDRESS FROM THE VAULT, NOT HARD-CODED (AUDIT.md Pass 42, P0-D10)
-- =============================================
--
-- Why: four database functions carried the production project address
-- (https://xzzzhlwmzotibrxdqmcm.supabase.co) as a literal:
--   request_push_dispatch, request_saved_search_alerts, request_exchange_rates
--     (the URL pg_net posts to), and
--   guard_profile_avatar (the avatar URL a user may save).
-- Any other environment built from these migrations (staging) therefore called
-- production's Edge Functions with its own secret, and rejected every avatar
-- uploaded to its own storage. Staging had to be built from edited copies.
--
-- Now every one of them asks public.project_url(), which returns the vault
-- secret `project_url` when it exists and production's address otherwise.
-- Production needs no setup and behaves exactly as before. Another
-- environment sets the secret once:
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url',
--     'Base address of this Supabase project, used by database functions');
--
-- The address is not secret (it ships in every app bundle); the vault is only
-- a per-project place to keep it. project_url() is security definer so the
-- avatar guard, which runs as the signed-in user, can read it; it returns
-- nothing but that address.

create or replace function public.project_url()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select rtrim(coalesce(
    (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1),
    'https://xzzzhlwmzotibrxdqmcm.supabase.co'
  ), '/');
$$;
revoke all on function public.project_url() from public, anon;
grant execute on function public.project_url() to authenticated, service_role;

create or replace function public.request_push_dispatch()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  if not coalesce((select enabled from public.push_settings), false) then return; end if;
  if not exists (select 1 from public.push_outbox where status = 'pending' and attempts < 5) then return; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_dispatch_secret';
  perform net.http_post(
    url := public.project_url() || '/functions/v1/push-dispatch',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
exception when others then
  null;  -- the retry picks it up; a failed call must never stop an event
end;
$$;
revoke all on function public.request_push_dispatch() from public, anon, authenticated;

create or replace function public.request_saved_search_alerts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  if not coalesce((select enabled from public.push_settings), false) then return; end if;
  if not exists (select 1 from public.saved_searches where alerts_enabled or email_alerts) then return; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_dispatch_secret';
  perform net.http_post(
    url := public.project_url() || '/functions/v1/saved-search-alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
exception when others then
  null;  -- the next run picks up anything missed
end;
$$;
revoke all on function public.request_saved_search_alerts() from public, anon, authenticated;

create or replace function public.request_exchange_rates()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'push_dispatch_secret';
  perform net.http_post(
    url := public.project_url() || '/functions/v1/exchange-rates',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
exception when others then
  null;  -- tomorrow's run tries again; the last rates stay in use
end;
$$;
revoke all on function public.request_exchange_rates() from public, anon, authenticated;

create or replace function public.guard_profile_avatar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.avatar_url is distinct from old.avatar_url
     and new.avatar_url is not null
     and new.avatar_url !~ (
       '^' || replace(public.project_url(), '.', '\.') || '/storage/v1/object/public/avatars/'
       || new.id::text || '/[A-Za-z0-9._-]{1,100}$'
     ) then
    raise exception 'avatar_url must be a photo in your own avatars folder'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_profile_avatar() from public, anon, authenticated;
