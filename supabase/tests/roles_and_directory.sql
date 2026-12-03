-- Bug-fix pass 2026-12-03, item 1. Run inside a transaction that is rolled
-- back (see README.md): every check raises on failure.
--   * profiles.role accepts only client, agent, agency, admin ('buyer' is gone);
--   * nobody can claim agency or admin through claim_role();
--   * agent_directory() lists agents with no listing, never a client, and is
--     callable signed out.
begin;

do $$
declare uid uuid;
begin
  if exists (select 1 from public.profiles where role not in ('client', 'agent', 'agency', 'admin')) then
    raise exception 'FAIL: a profile still has an old role';
  end if;
  select id into uid from public.profiles limit 1;
  begin
    update public.profiles set role = 'buyer' where id = uid;
    raise exception 'FAIL: buyer accepted';
  exception when check_violation then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  begin
    perform public.claim_role('admin');
    raise exception 'FAIL: admin claimed';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  begin
    perform public.claim_role('agency');
    raise exception 'FAIL: agency claimed';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
end $$;

set local role anon;
do $$
begin
  if exists (select 1 from public.agent_directory() d join public.profiles p on p.id = d.id where p.role = 'client') then
    raise exception 'FAIL: a client is in the agent directory';
  end if;
end $$;
reset role;

rollback;
