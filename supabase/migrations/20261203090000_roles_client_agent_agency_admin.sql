-- Bug-fix pass 2026-12-03, item 1: one role model, enforced by the database.
--
-- profiles.role held 'buyer' and 'agent'. The agreed model is client, agent,
-- agency and admin ('buyer' was the old name for client). Existing rows are
-- renamed in place (an UPDATE, nothing removed) and a CHECK makes any other
-- value impossible to write.
--
-- Compatibility: app builds already on phones still send 'buyer' to
-- claim_role() and as signup metadata. claim_role() maps 'buyer' to 'client',
-- and handle_new_user() turns every non-agent signup into 'client', so those
-- builds keep working. Nobody can give themselves 'agency' or 'admin' here:
-- self-service stays agent <-> client, inside the 5-minute window as before.
-- Moderation stays where it is (public.moderators / is_moderator()).

alter table public.profiles drop constraint if exists profiles_role_check;

update public.profiles set role = 'client' where role = 'buyer';

alter table public.profiles alter column role set default 'client';

alter table public.profiles
  add constraint profiles_role_check check (role in ('client', 'agent', 'agency', 'admin'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  insert into public.profiles (id, full_name, avatar_url, role, agency_name, preferred_language)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name')), 80), ''),
    new.raw_user_meta_data->>'avatar_url',
    case when new.raw_user_meta_data->>'role' = 'agent' then 'agent' else 'client' end,
    case when new.raw_user_meta_data->>'role' = 'agent'
         then nullif(left(btrim(new.raw_user_meta_data->>'agency_name'), 80), '') else null end,
    case when new.raw_user_meta_data->>'preferred_language'
              in ('sq','en','de','it','es','pl','ru','fr')
         then new.raw_user_meta_data->>'preferred_language' else 'sq' end
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

create or replace function public.claim_role(new_role text)
returns public.profiles
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  result public.profiles;
  wanted text := case when new_role = 'buyer' then 'client' else new_role end;
begin
  -- Self-service is agent <-> client only; agency and admin are granted, not claimed.
  if wanted not in ('agent', 'client') then
    raise exception 'invalid role: %', new_role;
  end if;

  select * into result from public.profiles
  where id = auth.uid()
  for update;

  if not found then
    raise exception 'no profile for current user';
  end if;

  if result.created_at < now() - interval '5 minutes' then
    raise exception 'role claim window has expired';
  end if;

  update public.profiles
  set role = wanted
  where id = auth.uid()
  returning * into result;

  return result;
end;
$function$;
