-- Matching works from both sides, and the agent can act on it (owner goal,
-- 2026-11-29: "an agent has a request in X city, another agent has the
-- client's home: that should arrive as a notification, on the phone or in
-- the browser").
--
-- Applied live 2026-11-29 (version 20261129144210), tested first in a rolled-back transaction.
--
-- Before (20261114224508_wanted_home_match_alerts): only a listing being
-- published was checked, and only the person who posted the request heard
-- about it. A request posted when fitting homes were already listed told
-- nobody, the listing's agent was never told, and an agent could not start a
-- conversation with the person asking (only clients start conversations).
--
-- Now, through queue_push (in-app notification centre, live in the browser,
-- and a phone push when the person has the app):
--   * a request is posted or reopened: every agent with fitting active
--     listings gets one `wanted_lead` (side 'request', how many of their
--     listings fit); the requester gets one `wanted_match` for the cheapest
--     fit (with how many fit);
--   * a listing goes live: as before, each fitting requester gets a
--     `wanted_match`; and now its agent gets one `wanted_lead` (side
--     'listing', how many requests it fits);
--   * public.offer_wanted_match(wanted, property, body): the listing's agent
--     sends that listing to the requester as a message. Allowed only when the
--     listing is theirs, active, and really fits the open request, and nobody
--     has blocked anybody.
-- The fit rule is one function, public.wanted_fits, the apps' matchesWanted
-- (src/features/leads/lib/leads.js). A failure in a trigger never blocks
-- publishing or posting a request.

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'message', 'inquiry', 'viewing_requested', 'viewing_updated',
  'listing_hidden', 'listing_restored', 'welcome', 'announcement', 'saved_search',
  'wanted_match', 'wanted_lead'
));

alter table public.push_outbox drop constraint push_outbox_kind_check;
alter table public.push_outbox add constraint push_outbox_kind_check check (kind in (
  'message', 'inquiry', 'viewing_requested', 'viewing_updated',
  'listing_hidden', 'listing_restored', 'welcome', 'announcement', 'saved_search',
  'wanted_match', 'wanted_lead'
));

-- Does this active listing fit this open request? (matchesWanted)
create or replace function public.wanted_fits(w public.wanted_homes, p public.properties)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p.status = 'active'
    and not coalesce(p.moderation_hold, false)
    and coalesce(w.status, 'open') = 'open'
    and (w.listing_type is null or w.listing_type = p.listing_type)
    and (
      public.place_stem(w.city) = ''
      or (public.place_stem(p.city) <> '' and (strpos(public.place_stem(p.city), public.place_stem(w.city)) > 0
                                       or strpos(public.place_stem(w.city), public.place_stem(p.city)) > 0))
    )
    and (w.max_price is null or w.max_price <= 0
         or p.price / case coalesce(p.currency, 'EUR') when 'ALL' then 98 when 'USD' then 1.15 else 1 end <= w.max_price)
    and (w.min_bedrooms is null or w.min_bedrooms <= 0 or coalesce(p.beds, -1) >= w.min_bedrooms)
$$;

revoke all on function public.wanted_fits(public.wanted_homes, public.properties) from public, anon, authenticated;

-- A listing goes live: tell each fitting requester (as before) and its agent.
create or replace function public.notify_wanted_matches()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lister uuid := coalesce(new.agent_id, new.owner_id);
  wh record;
  fits int := 0;
begin
  if new.status <> 'active' or coalesce(new.moderation_hold, false) then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status = 'active' then
    return new;
  end if;

  for wh in
    select w.id, w.client_id
    from public.wanted_homes w
    where w.client_id is distinct from new.owner_id
      and w.client_id is distinct from new.agent_id
      and public.wanted_fits(w, new)
    order by w.created_at
    limit 500
  loop
    fits := fits + 1;
    perform public.queue_push(
      wh.client_id,
      'wanted_match',
      jsonb_build_object('property_id', new.id, 'wanted_home_id', wh.id),
      'wm:' || wh.id::text || ':' || new.id::text
    );
  end loop;

  if fits > 0 then
    perform public.queue_push(
      lister,
      'wanted_lead',
      jsonb_build_object('side', 'listing', 'property_id', new.id, 'count', fits),
      'wl:p:' || new.id::text
    );
  end if;
  return new;
exception when others then
  return new;
end;
$$;

revoke all on function public.notify_wanted_matches() from public, anon, authenticated;

-- A request is posted or reopened: tell each agent with fitting listings,
-- and the requester what already fits.
create or replace function public.notify_wanted_leads()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ag record;
  cheapest uuid;
  total int;
begin
  if coalesce(new.status, 'open') <> 'open' then
    return new;
  end if;
  if tg_op = 'UPDATE' and coalesce(old.status, 'open') = 'open' then
    return new;
  end if;

  for ag in
    select coalesce(p.agent_id, p.owner_id) as agent,
           count(*)::int as n,
           (array_agg(p.id order by p.created_at desc))[1] as property_id
    from public.properties p
    where p.status = 'active'
      and coalesce(p.agent_id, p.owner_id) is distinct from new.client_id
      and public.wanted_fits(new, p)
    group by 1
    limit 200
  loop
    perform public.queue_push(
      ag.agent,
      'wanted_lead',
      jsonb_build_object('side', 'request', 'wanted_home_id', new.id, 'property_id', ag.property_id,
                         'city', new.city, 'count', ag.n),
      'wl:w:' || new.id::text || ':' || ag.agent::text
    );
  end loop;

  select count(*)::int,
         (array_agg(p.id order by p.price / case coalesce(p.currency, 'EUR') when 'ALL' then 98 when 'USD' then 1.15 else 1 end))[1]
    into total, cheapest
  from public.properties p
  where p.status = 'active'
    and coalesce(p.agent_id, p.owner_id) is distinct from new.client_id
    and public.wanted_fits(new, p);
  if total > 0 then
    perform public.queue_push(
      new.client_id,
      'wanted_match',
      jsonb_build_object('property_id', cheapest, 'wanted_home_id', new.id, 'count', total),
      'wm:' || new.id::text || ':' || cheapest::text
    );
  end if;
  return new;
exception when others then
  return new;
end;
$$;

revoke all on function public.notify_wanted_leads() from public, anon, authenticated;

drop trigger if exists wanted_homes_notify_leads on public.wanted_homes;
create trigger wanted_homes_notify_leads
  after insert or update of status on public.wanted_homes
  for each row execute function public.notify_wanted_leads();

-- The listing's agent sends it to the person asking, as a message.
create or replace function public.offer_wanted_match(p_wanted uuid, p_property uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  w public.wanted_homes;
  p public.properties;
  body text := btrim(coalesce(p_body, ''));
  conv uuid;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if length(body) = 0 or length(body) > 2000 then
    raise exception 'message length' using errcode = '22023';
  end if;
  select * into w from public.wanted_homes where id = p_wanted;
  select * into p from public.properties where id = p_property;
  if w.id is null or p.id is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if me is distinct from p.agent_id and me is distinct from p.owner_id then
    raise exception 'not your listing' using errcode = '42501';
  end if;
  if w.client_id = me then
    raise exception 'your own request' using errcode = '42501';
  end if;
  if not public.wanted_fits(w, p) then
    raise exception 'listing does not fit this request' using errcode = '22023';
  end if;
  if public.users_have_block(w.client_id, me) then
    raise exception 'there is a block between these people' using errcode = '42501';
  end if;

  select c.id into conv from public.conversations c
  where c.property_id = p.id and c.client_id = w.client_id and c.agent_id = me
  limit 1;
  if conv is null then
    insert into public.conversations (property_id, client_id, agent_id, last_message_at, unread_for_client, unread_for_agent)
    values (p.id, w.client_id, me, now(), 0, 0)
    returning id into conv;
  end if;
  insert into public.messages (conversation_id, sender_id, body) values (conv, me, body);
  return conv;
end;
$$;

revoke all on function public.offer_wanted_match(uuid, uuid, text) from public, anon;
grant execute on function public.offer_wanted_match(uuid, uuid, text) to authenticated;

-- The open requests that fit the caller's own active listings, with which
-- listings fit. Never who asked: that only reaches them through a message.
create or replace function public.my_wanted_leads()
returns table (
  wanted_id uuid, city text, listing_type text, max_price numeric, min_bedrooms integer,
  notes text, created_at timestamptz, property_ids uuid[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select w.id, w.city, w.listing_type, w.max_price, w.min_bedrooms, w.notes, w.created_at,
         array_agg(p.id order by p.created_at desc)
  from public.wanted_homes w
  join public.properties p
    on coalesce(p.agent_id, p.owner_id) = auth.uid()
   and public.wanted_fits(w, p)
  where auth.uid() is not null
    and w.client_id is distinct from auth.uid()
    and not public.users_have_block(w.client_id, auth.uid())
  group by w.id
  order by w.created_at desc
  limit 100
$$;

revoke all on function public.my_wanted_leads() from public, anon;
grant execute on function public.my_wanted_leads() to authenticated;
