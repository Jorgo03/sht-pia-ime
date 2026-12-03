-- Bug-fix pass 2026-12-03, item 8: a wanted home can say what kind of
-- property it is (the page already asked for "the city, the type, the
-- budget", but the form had no type). Optional, from the same list as
-- listings, and used by the matching rule that the alerts to buyers and the
-- agents' leads both go through (wanted_fits).

alter table public.wanted_homes
  add column if not exists property_type text
  check (property_type is null or property_type in ('apartment', 'house', 'villa', 'land', 'commercial', 'office', 'garage'));

create or replace function public.wanted_fits(w public.wanted_homes, p public.properties)
returns boolean
language sql
stable
set search_path to ''
as $function$
  select p.status = 'active'
    and not coalesce(p.moderation_hold, false)
    and coalesce(w.status, 'open') = 'open'
    and (w.listing_type is null or w.listing_type = p.listing_type)
    and (w.property_type is null or w.property_type = p.property_type)
    and (
      public.place_stem(w.city) = ''
      or (public.place_stem(p.city) <> '' and (strpos(public.place_stem(p.city), public.place_stem(w.city)) > 0
                                       or strpos(public.place_stem(w.city), public.place_stem(p.city)) > 0))
    )
    and (w.max_price is null or w.max_price <= 0
         or p.price / case coalesce(p.currency, 'EUR') when 'ALL' then 98 when 'USD' then 1.15 else 1 end <= w.max_price)
    and (w.min_bedrooms is null or w.min_bedrooms <= 0 or coalesce(p.beds, -1) >= w.min_bedrooms)
$function$;

-- Agents see the requested type in their leads too. The result gains a
-- column, so the function is replaced, not redefined.
drop function if exists public.my_wanted_leads();
create function public.my_wanted_leads()
returns table (wanted_id uuid, city text, listing_type text, property_type text, max_price numeric, min_bedrooms integer, notes text, created_at timestamptz, property_ids uuid[])
language sql
stable
security definer
set search_path to ''
as $function$
  select w.id, w.city, w.listing_type, w.property_type, w.max_price, w.min_bedrooms, w.notes, w.created_at,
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
$function$;
revoke all on function public.my_wanted_leads() from public, anon;
grant execute on function public.my_wanted_leads() to authenticated, service_role;
