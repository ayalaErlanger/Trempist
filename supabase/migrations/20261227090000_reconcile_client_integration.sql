-- Brings any TRAMPIST database to the state the web client needs. It deletes no
-- data and can be run more than once. Run it after either of these:
--   a. 20261213134500_initial_schema.sql and
--      20261223090000_client_integration.sql; or
--   b. 20261213134500_initial_schema.sql and the earlier server migrations
--      (20261221120000, 20261221130000, 20261223120000). In that case do NOT
--      run 20261223090000_client_integration.sql: it fails on objects that
--      already exist, and this file replaces it.

begin;

-- 1. Store the phone and city entered at registration. With email confirmation
--    enabled there is no session at sign-up, so they arrive as user metadata.
create or replace function public.handle_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  profile_name text;
begin
  profile_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'User'
  );
  insert into public.profiles (id, name, email, phone, city)
  values (
    new.id, profile_name, new.email,
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'city'), '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

-- 2. Profiles the current user may see. Names are visible to approved members
--    of a shared community; contact details follow each member's visibility
--    settings, except for administrators of that community, who also see
--    pending applicants. Platform administrators see everyone.
-- Dropped first because an earlier version returned different columns.
drop function if exists public.list_visible_profiles();
create function public.list_visible_profiles()
returns table (
  id uuid,
  name text,
  email text,
  phone text,
  city text,
  phone_visible boolean,
  is_platform_admin boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  with viewer as (
    select auth.uid() as user_id, public.is_platform_admin() as is_admin
  ),
  my_communities as (
    select m.community_id, m.role
    from public.community_memberships m
    join public.communities c on c.id = m.community_id
    where m.user_id = (select v.user_id from viewer v)
      and m.status = 'approved'
      and c.status = 'active'
  ),
  related as (
    select m.user_id, bool_or(mine.role = 'admin') as managed
    from public.community_memberships m
    join my_communities mine on mine.community_id = m.community_id
    where m.status = 'approved'
       or (m.status = 'pending' and mine.role = 'admin')
    group by m.user_id
  ),
  visible as (
    select p.*,
      (p.id = v.user_id or v.is_admin or coalesce(r.managed, false)) as full_access,
      v.is_admin as viewer_is_admin
    from public.profiles p
    cross join viewer v
    left join related r on r.user_id = p.id
    where v.user_id is not null
      and (p.id = v.user_id or v.is_admin or r.user_id is not null)
  )
  select x.id,
         x.name,
         case when x.full_access or x.email_visible then x.email end,
         case when x.full_access or x.phone_visible then x.phone end,
         case when x.full_access or x.city_visible then x.city end,
         x.phone_visible,
         (x.id = auth.uid() or x.viewer_is_admin) and exists (
           select 1 from public.platform_admins pa where pa.user_id = x.id
         )
  from visible x;
$$;

-- 3. Communities the current user has any membership in, including pending ones
--    (so the applicant can see what they applied to). Invitation codes are
--    returned to administrators only.
drop function if exists public.list_visible_communities();
create function public.list_visible_communities()
returns table (
  id uuid,
  name text,
  city text,
  time_zone text,
  description text,
  invitation_code text,
  status text
)
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select c.id, c.name, c.city, c.time_zone, c.description,
         case when public.is_platform_admin() or public.is_community_admin(c.id)
           then c.invitation_code end,
         c.status
  from public.communities c
  where public.is_platform_admin()
     or exists (
       select 1 from public.community_memberships m
       where m.community_id = c.id and m.user_id = auth.uid()
     )
  order by c.created_at;
$$;

-- 4. Approved members can see who else is an approved member.
drop policy if exists memberships_select_fellow_members on public.community_memberships;
create policy memberships_select_fellow_members
  on public.community_memberships for select to authenticated
  using (
    status = 'approved'
    and public.is_approved_community_member(community_id)
  );

-- 5. Release waiting-list holds that were not confirmed within 15 minutes.
create or replace function public.expire_ride_waitlist_seats()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  hold record;
begin
  for hold in
    select w.ride_id
    from public.ride_waitlist w
    where w.status = 'notified'
      and w.notified_at <= clock_timestamp() - interval '15 minutes'
  loop
    perform public.expire_ride_waitlist_seat(hold.ride_id);
  end loop;
end;
$$;

revoke all on function public.list_visible_profiles() from public, anon, authenticated;
revoke all on function public.list_visible_communities() from public, anon, authenticated;
revoke all on function public.expire_ride_waitlist_seats() from public, anon, authenticated;
grant execute on function public.list_visible_profiles() to authenticated;
grant execute on function public.list_visible_communities() to authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule(
    'expire-ride-waitlist-seats', '* * * * *',
    'select public.expire_ride_waitlist_seats()'
  );
exception when others then
  raise notice 'pg_cron is unavailable (%); schedule expire_ride_waitlist_seats() manually.', sqlerrm;
end;
$$;

-- 6. Private bucket for parcel photos. Object keys:
--    community-uuid/uploader-uuid/file-uuid.ext
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'parcel-photos', 'parcel-photos', false, 2000000,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists parcel_photos_insert_own on storage.objects;
create policy parcel_photos_insert_own
  on storage.objects for insert to authenticated
  with check (
    case
      when bucket_id = 'parcel-photos'
       and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
      then split_part(name, '/', 2) = (select auth.uid())::text
       and public.is_approved_community_member(split_part(name, '/', 1)::uuid)
      else false
    end
  );

-- The parcel subquery is itself limited by the parcel_requests policies, so
-- only approved members of the parcel's community pass it.
drop policy if exists parcel_photos_select_members on storage.objects;
create policy parcel_photos_select_members
  on storage.objects for select to authenticated
  using (
    bucket_id = 'parcel-photos'
    and (
      split_part(name, '/', 2) = (select auth.uid())::text
      or exists (
        select 1 from public.parcel_requests p
        where p.photo_path = storage.objects.name
      )
    )
  );

-- Lets the client clean up an upload whose parcel was never created.
drop policy if exists parcel_photos_delete_unused_own on storage.objects;
create policy parcel_photos_delete_unused_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'parcel-photos'
    and split_part(name, '/', 2) = (select auth.uid())::text
    and not exists (
      select 1 from public.parcel_requests p
      where p.photo_path = storage.objects.name
    )
  );

commit;

-- Let the API see the new functions immediately.
notify pgrst, 'reload schema';
