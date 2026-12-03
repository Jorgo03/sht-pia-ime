-- Bug-fix pass 2026-12-03, item 1 (decision C): the agencies page lists every
-- agent and agency account, also those with no live listing yet.
--
-- The page used to build its list from the agent_id of active listings, so an
-- agent with none never appeared and the page said "no agencies yet" while 7
-- agent accounts existed. profiles.role is not readable by signed-out
-- visitors, so the list comes from this function instead. It returns only
-- what an agent's public page already shows (name, office, photo) plus the
-- live listing count, for role agent or agency, nothing for clients.

create or replace function public.agent_directory(p_limit integer default 200, p_offset integer default 0)
returns table (id uuid, full_name text, agency_name text, avatar_url text, role text, listings bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.full_name,
    p.agency_name,
    p.avatar_url,
    p.role,
    (select count(*) from public.properties x where x.agent_id = p.id and x.status = 'active') as listings
  from public.profiles p
  where p.role in ('agent', 'agency')
    -- Nothing to show without a name or an office.
    and coalesce(nullif(btrim(p.agency_name), ''), nullif(btrim(p.full_name), '')) is not null
  order by listings desc, lower(coalesce(nullif(btrim(p.agency_name), ''), p.full_name)), p.id
  limit least(greatest(coalesce(p_limit, 200), 1), 500)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function public.agent_directory(integer, integer) from public;
grant execute on function public.agent_directory(integer, integer) to anon, authenticated;
