-- Bug-fix pass 2026-12-03, item 2: no active listing without an owner.
--
-- properties.owner_id pointed at auth.users with ON DELETE SET NULL, so when
-- an account was deleted its listings stayed active with nobody behind them:
-- no publisher card, no viewing, no message box (listing 83afd071…, "Ali
-- Demi"). From now on:
--   * owner_id points at public.profiles (every owner has a profile);
--   * a listing that loses its owner is paused in the same statement, by a
--     trigger that also runs for the foreign key's SET NULL;
--   * a CHECK makes an active listing without an owner impossible.
--
-- Owner decision B (2026-12-03): the one orphan is deleted. Its favourites,
-- views and price history go with it (ON DELETE CASCADE); it has no viewings
-- or chats. Its 3 photos stay in Storage: Supabase refuses deletes on
-- storage.objects from SQL, so they are removed with the Storage API
-- (MANUAL_STEPS.md M11.1). The guard `owner_id is null` makes this a no-op on
-- any database where that row is not an orphan (staging, a fresh project).

delete from public.properties
where id = '83afd071-1db3-4ac5-9cba-a4c0990c5376'
  and owner_id is null;

alter table public.properties drop constraint if exists properties_owner_id_fkey;
alter table public.properties
  add constraint properties_owner_id_fkey
  foreign key (owner_id) references public.profiles (id) on delete set null;

create or replace function public.pause_ownerless_listing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is null and new.status = 'active' then
    new.status := 'paused';
  end if;
  return new;
end;
$$;

drop trigger if exists properties_pause_ownerless on public.properties;
create trigger properties_pause_ownerless
  before insert or update of owner_id, status on public.properties
  for each row execute function public.pause_ownerless_listing();

alter table public.properties
  add constraint properties_active_has_owner check (status <> 'active' or owner_id is not null);
