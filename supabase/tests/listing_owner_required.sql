-- Bug-fix pass 2026-12-03, item 2. Run in a transaction that is rolled back:
-- a listing that loses its owner is paused at once, cannot be made active
-- again without one, and no active listing is ownerless.
begin;
do $$
declare pid uuid; st text;
begin
  if exists (select 1 from public.properties where status = 'active' and owner_id is null) then
    raise exception 'FAIL: an active listing has no owner';
  end if;
  select id into pid from public.properties where status = 'active' limit 1;
  update public.properties set owner_id = null where id = pid;
  select status into st from public.properties where id = pid;
  if st <> 'paused' then raise exception 'FAIL: ownerless listing stayed %', st; end if;
  update public.properties set status = 'active' where id = pid;
  select status into st from public.properties where id = pid;
  if st = 'active' then raise exception 'FAIL: reactivated without an owner'; end if;
end $$;
rollback;
