-- =============================================
-- CAPTURE DASHBOARD-ONLY OBJECTS (Phase 0 drift, AUDIT.md Pass 42 P0-D7..D9)
-- =============================================
--
-- Why: rebuilding the database from supabase/migrations/ on the staging
-- project (2026-11-30) and diffing its catalog against production showed three
-- things that exist in production but in no migration. They were made by hand
-- in the dashboard, so a fresh database built from the repo lacked them:
--
--   P0-D7  the `avatars` storage bucket (public, 2 MB, JPEG/PNG/WebP). Every
--          avatar policy and guard_profile_avatar() assume it exists; without
--          it, profile-photo uploads fail on any rebuilt database.
--   P0-D8  the `property-images` bucket's limits (50 MB, images + MP4/MOV).
--          The migration that created the bucket set no limits, so a rebuilt
--          bucket accepted any file type at any size.
--   P0-D9  two indexes on public.properties: owner_id (every "my listings"
--          query and every RLS check on owner_id) and listing_type (the
--          sale/rent filter).
--
-- The values below were read from production's catalog (storage.buckets,
-- pg_indexes) on 2026-11-30. Everything is idempotent: on production, where all
-- of it already exists with these exact values, it changes nothing. Applied to
-- staging on 2026-11-30; NOT applied to production (needs "approve prod", and
-- is a no-op there anyway).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars', 'avatars', true, 2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

update storage.buckets
   set file_size_limit = 52428800,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime']
 where id = 'property-images';

create index if not exists idx_properties_owner on public.properties using btree (owner_id);
create index if not exists idx_properties_listing_type on public.properties using btree (listing_type);
