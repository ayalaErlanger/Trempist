-- TRAMPIST initial application schema.
-- Apply only after reviewing this migration; no demo/localStorage data is moved.
-- Ride date/time values are local wall time interpreted in the ride's stored
-- IANA time zone. Call expire_ride_waitlist_seat for rides on a schedule (for
-- example, once per minute via pg_cron) to release unclaimed 15-minute holds.
-- The 15-minute confirmation window is provisional and needs product approval.
-- Create a private parcel-photos Storage bucket separately. Use object keys
-- community-uuid/uploader-uuid/file-uuid.ext; Storage INSERT policies must
-- verify uploader ownership and approved membership, while SELECT policies
-- must require an approved member and a matching parcel_requests.photo_path.
-- Do not make this bucket public. Define cleanup/retention for cancelled parcels.
-- The platform-admin allowlist must be bootstrapped by a trusted dashboard
-- session; never expose service_role credentials to a browser.
-- Configure a community IANA time zone before enabling ride/parcel writes.
-- Repeated fall-back wall times resolve using PostgreSQL's standard-time rule.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  name text not null check (char_length(btrim(name)) > 0),
  email text,
  phone text,
  city text,
  phone_visible boolean not null default false,
  email_visible boolean not null default false,
  city_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_email_lower_key
  on public.profiles (lower(email))
  where email is not null;

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) > 0),
  city text not null check (char_length(btrim(city)) > 0),
  time_zone text not null,
  description text not null default '',
  invitation_code text not null check (char_length(btrim(invitation_code)) >= 4),
  status text not null default 'active'
    check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index communities_invitation_code_lower_key
  on public.communities (lower(btrim(invitation_code)));

create table public.community_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  community_id uuid not null references public.communities (id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  role text not null default 'member'
    check (role in ('member', 'admin')),
  requested_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, community_id),
  unique (id, community_id, user_id),
  check (role = 'member' or status = 'approved')
);

create index community_memberships_community_status_idx
  on public.community_memberships (community_id, status, role);
create index community_memberships_user_status_idx
  on public.community_memberships (user_id, status);

create table public.rides (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete restrict,
  driver_id uuid not null references public.profiles (id) on delete restrict,
  origin text not null check (char_length(btrim(origin)) > 0),
  destination text not null check (char_length(btrim(destination)) > 0),
  origin_area text not null default '',
  destination_area text not null default '',
  ride_date date not null,
  ride_time time without time zone not null,
  time_zone text not null,
  seats_total integer not null check (seats_total between 1 and 8),
  seats_available integer not null check (
    seats_available >= 0 and seats_available <= seats_total
  ),
  price numeric(10, 2) check (price is null or price >= 0),
  payment_status text generated always as (
    case when price is null then 'free' else 'paid' end
  ) stored,
  ride_type text not null check (ride_type in ('passengers', 'parcels', 'both')),
  description text not null default '',
  approval_required boolean not null default false,
  status text not null default 'active'
    check (status in ('active', 'full', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, community_id),
  check (
    (status in ('active', 'full') and
      ((seats_available = 0 and status = 'full') or
       (seats_available > 0 and status = 'active')))
    or status in ('cancelled', 'completed')
  )
);

create index rides_community_status_date_idx
  on public.rides (community_id, status, ride_date, ride_time);
create index rides_driver_idx on public.rides (driver_id, created_at desc);

create table public.ride_join_requests (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null,
  community_id uuid not null,
  passenger_id uuid not null references public.profiles (id) on delete restrict,
  seats integer not null default 1 check (seats between 1 and 8),
  status text not null
    check (status in ('pending', 'approved', 'rejected', 'waiting', 'joined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (ride_id, community_id)
    references public.rides (id, community_id) on delete restrict,
  unique (id, ride_id, community_id, passenger_id)
);

create unique index ride_join_requests_one_active_per_passenger
  on public.ride_join_requests (ride_id, passenger_id)
  where status in ('pending', 'approved', 'joined', 'waiting');
create index ride_join_requests_driver_lookup_idx
  on public.ride_join_requests (ride_id, status, created_at);
create index ride_join_requests_passenger_idx
  on public.ride_join_requests (passenger_id, created_at desc);

create table public.ride_waitlist (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  ride_id uuid not null,
  community_id uuid not null,
  passenger_id uuid not null,
  queue_position bigint not null check (queue_position > 0),
  status text not null default 'waiting'
    check (status in ('waiting', 'notified', 'accepted', 'declined', 'cancelled')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (request_id, ride_id, community_id, passenger_id)
    references public.ride_join_requests (id, ride_id, community_id, passenger_id)
    on delete restrict,
  unique (request_id),
  unique (ride_id, community_id, queue_position),
  check ((status = 'notified') = (notified_at is not null))
);

create unique index ride_waitlist_one_outstanding_seat_offer
  on public.ride_waitlist (ride_id)
  where status = 'notified';
create index ride_waitlist_queue_idx
  on public.ride_waitlist (ride_id, community_id, queue_position)
  where status = 'waiting';

create table public.parcel_requests (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete restrict,
  requester_id uuid not null references public.profiles (id) on delete restrict,
  time_zone text not null,
  origin text not null check (char_length(btrim(origin)) > 0),
  destination text not null check (char_length(btrim(destination)) > 0),
  pickup_address text not null check (char_length(btrim(pickup_address)) > 0),
  delivery_address text not null check (char_length(btrim(delivery_address)) > 0),
  pickup_date date not null,
  delivery_date date not null,
  description text not null check (char_length(btrim(description)) > 0),
  photo_path text,
  price numeric(10, 2) check (price is null or price >= 0),
  payment_status text generated always as (
    case when price is null then 'free' else 'paid' end
  ) stored,
  status text not null default 'published'
    check (status in ('published', 'offer_received', 'offer_accepted', 'collected', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, community_id),
  check (delivery_date >= pickup_date)
);

create index parcel_requests_community_status_dates_idx
  on public.parcel_requests (community_id, status, pickup_date, delivery_date);
create index parcel_requests_requester_idx
  on public.parcel_requests (requester_id, created_at desc);
create unique index parcel_requests_photo_path_key
  on public.parcel_requests (photo_path)
  where photo_path is not null;

create table public.delivery_offers (
  id uuid primary key default gen_random_uuid(),
  parcel_id uuid not null,
  community_id uuid not null,
  offering_user_id uuid not null references public.profiles (id) on delete restrict,
  related_ride_id uuid,
  message text not null default '',
  price numeric(10, 2) check (price is null or price >= 0),
  payment_status text generated always as (
    case when price is null then 'free' else 'paid' end
  ) stored,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (parcel_id, community_id)
    references public.parcel_requests (id, community_id) on delete restrict,
  foreign key (related_ride_id, community_id)
    references public.rides (id, community_id) on delete restrict,
  unique (id, parcel_id, community_id)
);

create unique index delivery_offers_one_active_per_provider
  on public.delivery_offers (parcel_id, offering_user_id)
  where status in ('pending', 'accepted');
create unique index delivery_offers_one_accepted_per_parcel
  on public.delivery_offers (parcel_id)
  where status = 'accepted';
create index delivery_offers_parcel_status_idx
  on public.delivery_offers (parcel_id, status, created_at);
create index delivery_offers_provider_idx
  on public.delivery_offers (offering_user_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  community_id uuid references public.communities (id) on delete set null,
  notification_type text not null check (char_length(btrim(notification_type)) > 0),
  title text not null check (char_length(btrim(title)) > 0),
  content text not null default '',
  href text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc);
create index notifications_unread_recipient_idx
  on public.notifications (recipient_id, created_at desc)
  where read_at is null;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();
create trigger communities_set_updated_at
before update on public.communities
for each row execute function public.set_updated_at();
create trigger community_memberships_set_updated_at
before update on public.community_memberships
for each row execute function public.set_updated_at();
create trigger rides_set_updated_at
before update on public.rides
for each row execute function public.set_updated_at();

create function public.sync_ride_capacity_status()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.status in ('active', 'full') then
    new.status := case when new.seats_available = 0 then 'full' else 'active' end;
  end if;
  return new;
end;
$$;

create trigger rides_sync_capacity_status
before insert or update on public.rides
for each row execute function public.sync_ride_capacity_status();

create trigger ride_join_requests_set_updated_at
before update on public.ride_join_requests
for each row execute function public.set_updated_at();
create trigger ride_waitlist_set_updated_at
before update on public.ride_waitlist
for each row execute function public.set_updated_at();
create trigger parcel_requests_set_updated_at
before update on public.parcel_requests
for each row execute function public.set_updated_at();
create trigger delivery_offers_set_updated_at
before update on public.delivery_offers
for each row execute function public.set_updated_at();

create function public.handle_auth_user_profile()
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
  insert into public.profiles (id, name, email)
  values (new.id, profile_name, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_profile_created
after insert or update of email on auth.users
for each row execute function public.handle_auth_user_profile();

create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = auth.uid()
  );
$$;

create function public.is_approved_community_member(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.community_memberships m
    join public.communities c on c.id = m.community_id
    where m.user_id = auth.uid()
      and m.community_id = p_community_id
      and m.status = 'approved'
      and c.status = 'active'
  );
$$;

create function public.is_community_admin(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.community_memberships m
    join public.communities c on c.id = m.community_id
    where m.user_id = auth.uid()
      and m.community_id = p_community_id
      and m.status = 'approved'
      and m.role = 'admin'
      and c.status = 'active'
  );
$$;

create function public.community_local_datetime(
  p_local_date date,
  p_local_time time without time zone,
  p_time_zone text
)
returns timestamptz
language plpgsql
stable
set search_path = pg_catalog, public
as $$
declare
  local_value timestamp without time zone;
  resolved_value timestamptz;
begin
  if p_local_date is null or p_local_time is null or p_time_zone is null
     or not exists (
       select 1 from pg_timezone_names z where z.name = p_time_zone
     ) then
    raise exception 'A valid local date, time, and IANA time zone are required';
  end if;

  local_value := p_local_date + p_local_time;
  resolved_value := local_value at time zone p_time_zone;
  if resolved_value at time zone p_time_zone <> local_value then
    raise exception 'The local time does not exist in the selected time zone';
  end if;
  return resolved_value;
end;
$$;

create function public.can_manage_ride(
  p_ride_id uuid,
  p_community_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select auth.uid() is not null and exists (
    select 1 from public.rides r
    where r.id = p_ride_id
      and r.community_id = p_community_id
      and public.is_approved_community_member(r.community_id)
      and (
        r.driver_id = auth.uid()
        or public.is_community_admin(r.community_id)
      )
  );
$$;

create function public.create_notification(
  p_recipient_id uuid,
  p_community_id uuid,
  p_type text,
  p_title text,
  p_content text,
  p_href text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  new_id uuid;
begin
  insert into public.notifications (
    recipient_id, community_id, notification_type, title, content, href
  )
  values (
    p_recipient_id, p_community_id, p_type, p_title, p_content, p_href
  )
  returning id into new_id;
  return new_id;
end;
$$;

create function public.notify_next_ride_waiter(p_ride_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  ride_row public.rides%rowtype;
  waiter public.ride_waitlist%rowtype;
  waiter_seats integer;
begin
  select * into ride_row
  from public.rides
  where id = p_ride_id
  for update;

  if not found or ride_row.status not in ('active', 'full')
     or ride_row.seats_available < 1
     or public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) <= clock_timestamp()
     or exists (
       select 1 from public.ride_waitlist w
       where w.ride_id = p_ride_id and w.status = 'notified'
     ) then
    return;
  end if;

  select w.* into waiter
  from public.ride_waitlist w
  join public.ride_join_requests r
    on r.id = w.request_id
   and r.status = 'waiting'
  join public.community_memberships m
    on m.user_id = w.passenger_id
   and m.community_id = w.community_id
   and m.status = 'approved'
  join public.communities c
    on c.id = w.community_id
   and c.status = 'active'
  where w.ride_id = p_ride_id
    and w.status = 'waiting'
    and ride_row.seats_available >= r.seats
  order by w.queue_position
  limit 1
  for update of w;

  if not found then
    return;
  end if;

  update public.ride_waitlist
  set status = 'notified', notified_at = now()
  where id = waiter.id;

  select r.seats into waiter_seats
  from public.ride_join_requests r
  where r.id = waiter.request_id;

  update public.rides
  set seats_available = seats_available - waiter_seats
  where id = p_ride_id;

  perform public.create_notification(
    waiter.passenger_id,
    waiter.community_id,
    'ride_waitlist_seat_available',
    'A seat is available',
    'A seat became available for ' || ride_row.origin || '–' ||
      ride_row.destination || '. Confirm your place in the ride.',
    '/rides/' || p_ride_id::text
  );
end;
$$;

create function public.expire_ride_waitlist_seat(p_ride_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  ride_row public.rides%rowtype;
  waitlist_row public.ride_waitlist%rowtype;
  request_row public.ride_join_requests%rowtype;
begin
  select * into ride_row
  from public.rides
  where id = p_ride_id
  for update;
  if not found then
    raise exception 'Ride not found';
  end if;
  if auth.uid() is not null
     and not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'Approved community membership required';
  end if;

  select * into waitlist_row
  from public.ride_waitlist
  where ride_id = p_ride_id and status = 'notified'
  for update;
  if not found or waitlist_row.notified_at > clock_timestamp() - interval '15 minutes' then
    return false;
  end if;

  select * into request_row
  from public.ride_join_requests
  where id = waitlist_row.request_id
  for update;
  if not found or request_row.status <> 'waiting' then
    raise exception 'Notified waitlist entry has no active request';
  end if;

  update public.ride_waitlist
  set status = 'declined', notified_at = null
  where id = waitlist_row.id;
  update public.ride_join_requests
  set status = 'cancelled'
  where id = request_row.id;
  update public.rides
  set seats_available = least(seats_total, seats_available + request_row.seats)
  where id = ride_row.id and status in ('active', 'full');

  perform public.create_notification(
    request_row.passenger_id,
    ride_row.community_id,
    'ride_waitlist_seat_expired',
    'The reserved seat expired',
    'The waiting-list seat was released because it was not confirmed in time.',
    '/rides/' || ride_row.id::text
  );
  perform public.notify_next_ride_waiter(ride_row.id);
  return true;
end;
$$;

create function public.get_community_profile(
  p_profile_id uuid,
  p_community_id uuid
)
returns table (
  id uuid,
  name text,
  email text,
  phone text,
  city text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_profile_id <> auth.uid()
     and not public.is_approved_community_member(p_community_id) then
    raise exception 'Approved community membership required';
  end if;

  return query
  select p.id,
         p.name,
         case when p.id = auth.uid() or p.email_visible then p.email end,
         case when p.id = auth.uid() or p.phone_visible then p.phone end,
         case when p.id = auth.uid() or p.city_visible then p.city end
  from public.profiles p
  where p.id = p_profile_id
    and (
      p.id = auth.uid()
      or exists (
        select 1
        from public.community_memberships m
        where m.user_id = p.id
          and m.community_id = p_community_id
          and m.status = 'approved'
      )
    );
end;
$$;

create function public.get_managed_community_details(p_community_id uuid)
returns table (
  id uuid,
  name text,
  city text,
  time_zone text,
  description text,
  invitation_code text,
  status text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_platform_admin()
     and not public.is_community_admin(p_community_id) then
    raise exception 'Community administrator privileges required';
  end if;

  return query
  select c.id, c.name, c.city, c.time_zone, c.description,
         c.invitation_code, c.status
  from public.communities c
  where c.id = p_community_id;
end;
$$;

create function public.request_community_membership(p_invitation_code text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  community_row public.communities%rowtype;
  membership_id uuid;
  requester_name text;
  admin_row record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_invitation_code is null or char_length(btrim(p_invitation_code)) < 4 then
    raise exception 'A valid invitation code is required';
  end if;

  select * into community_row
  from public.communities
  where status = 'active'
    and lower(btrim(invitation_code)) = lower(btrim(p_invitation_code))
  for share;
  if not found then
    raise exception 'Invitation code is invalid or inactive';
  end if;

  insert into public.community_memberships as existing (
    user_id, community_id, status, role
  )
  values (auth.uid(), community_row.id, 'pending', 'member')
  on conflict (user_id, community_id) do update
    set status = 'pending', role = 'member', requested_at = now()
    where existing.status = 'rejected'
  returning id into membership_id;

  if membership_id is null then
    raise exception 'A membership request already exists';
  end if;

  select name into requester_name
  from public.profiles
  where id = auth.uid();

  for admin_row in
    select user_id
    from public.community_memberships
    where community_id = community_row.id
      and status = 'approved'
      and role = 'admin'
  loop
    perform public.create_notification(
      admin_row.user_id,
      community_row.id,
      'community_membership_requested',
      'New community membership request',
      coalesce(requester_name, 'A user') || ' requested to join ' ||
        community_row.name || '.',
      '/admin/community'
    );
  end loop;

  return membership_id;
end;
$$;

create function public.decide_community_membership(
  p_membership_id uuid,
  p_approved boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  membership_row public.community_memberships%rowtype;
  community_name text;
begin
  select * into membership_row
  from public.community_memberships
  where id = p_membership_id
  for update;
  if not found then
    raise exception 'Membership request not found';
  end if;
  if membership_row.user_id = auth.uid() then
    raise exception 'Users cannot approve their own membership';
  end if;
  if not public.is_platform_admin()
     and not public.is_community_admin(membership_row.community_id) then
    raise exception 'Community administrator privileges required';
  end if;
  if membership_row.status <> 'pending' then
    raise exception 'Membership request is no longer pending';
  end if;
  if p_approved is null then
    raise exception 'Approval decision is required';
  end if;

  update public.community_memberships
  set status = case when p_approved then 'approved' else 'rejected' end
  where id = membership_row.id;

  select name into community_name
  from public.communities
  where id = membership_row.community_id;

  perform public.create_notification(
    membership_row.user_id,
    membership_row.community_id,
    case when p_approved then 'community_membership_approved'
         else 'community_membership_rejected' end,
    case when p_approved then 'Community membership approved'
         else 'Community membership rejected' end,
    case when p_approved
      then 'Your request to join ' || community_name || ' was approved.'
      else 'Your request to join ' || community_name || ' was rejected.'
    end,
    '/communities'
  );
end;
$$;

create function public.remove_community_member(p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  membership_row public.community_memberships%rowtype;
begin
  select * into membership_row
  from public.community_memberships
  where id = p_membership_id
  for update;
  if not found then
    raise exception 'Membership not found';
  end if;
  if membership_row.user_id = auth.uid() then
    raise exception 'Community administrators cannot remove themselves';
  end if;
  if not public.is_platform_admin()
     and not public.is_community_admin(membership_row.community_id) then
    raise exception 'Community administrator privileges required';
  end if;
  if membership_row.status = 'rejected' then
    raise exception 'Membership is already rejected';
  end if;

  update public.community_memberships
  set status = 'rejected', role = 'member'
  where id = membership_row.id;
  perform public.create_notification(
    membership_row.user_id,
    membership_row.community_id,
    'community_membership_removed',
    'Community membership ended',
    'Your membership in this community was ended by an administrator.',
    '/communities'
  );
end;
$$;

create function public.assign_community_admin(
  p_user_id uuid,
  p_community_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  membership_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform administrator privileges required';
  end if;
  if not exists (
    select 1 from public.profiles where id = p_user_id
  ) or not exists (
    select 1 from public.communities where id = p_community_id
  ) then
    raise exception 'User or community not found';
  end if;

  insert into public.community_memberships (
    user_id, community_id, status, role
  )
  values (p_user_id, p_community_id, 'approved', 'admin')
  on conflict (user_id, community_id) do update
    set status = 'approved', role = 'admin', updated_at = now()
  returning id into membership_id;
  return membership_id;
end;
$$;

create function public.create_community(
  p_name text,
  p_city text,
  p_time_zone text,
  p_description text,
  p_invitation_code text
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  community_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Platform administrator privileges required';
  end if;
  if p_time_zone is null or not exists (
    select 1 from pg_timezone_names z where z.name = p_time_zone
  ) then
    raise exception 'A valid IANA time zone is required';
  end if;
  insert into public.communities (
    name, city, time_zone, description, invitation_code
  )
  values (
    btrim(p_name), btrim(p_city), p_time_zone, coalesce(p_description, ''),
    upper(btrim(p_invitation_code))
  )
  returning id into community_id;
  return community_id;
end;
$$;

create function public.update_community_as_platform_admin(
  p_community_id uuid,
  p_name text,
  p_city text,
  p_time_zone text,
  p_description text,
  p_invitation_code text,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform administrator privileges required';
  end if;
  if p_time_zone is null or not exists (
    select 1 from pg_timezone_names z where z.name = p_time_zone
  ) then
    raise exception 'A valid IANA time zone is required';
  end if;
  update public.communities
  set name = btrim(p_name),
      city = btrim(p_city),
      time_zone = p_time_zone,
      description = coalesce(p_description, ''),
      invitation_code = upper(btrim(p_invitation_code)),
      status = p_status
  where id = p_community_id;
  if not found then
    raise exception 'Community not found';
  end if;
end;
$$;

create function public.update_managed_community_details(
  p_community_id uuid,
  p_name text,
  p_description text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_community_admin(p_community_id) then
    raise exception 'Community administrator privileges required';
  end if;
  update public.communities
  set name = btrim(p_name), description = coalesce(p_description, '')
  where id = p_community_id and status = 'active';
  if not found then
    raise exception 'Active community not found';
  end if;
end;
$$;

create function public.create_ride(
  p_community_id uuid,
  p_origin text,
  p_destination text,
  p_origin_area text,
  p_destination_area text,
  p_ride_date date,
  p_ride_time time without time zone,
  p_seats_total integer,
  p_price numeric,
  p_ride_type text,
  p_description text,
  p_approval_required boolean
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  ride_id uuid;
  community_time_zone text;
begin
  if auth.uid() is null
     or not public.is_approved_community_member(p_community_id) then
    raise exception 'Approved community membership required';
  end if;
  select c.time_zone into community_time_zone
  from public.communities c
  where c.id = p_community_id and c.status = 'active';
  if public.community_local_datetime(
       p_ride_date, p_ride_time, community_time_zone
     ) <= clock_timestamp() then
    raise exception 'Ride date and time must be in the future';
  end if;
  insert into public.rides (
    community_id, driver_id, origin, destination, origin_area,
    destination_area, ride_date, ride_time, time_zone, seats_total,
    seats_available, price, ride_type, description, approval_required, status
  )
  values (
    p_community_id, auth.uid(), btrim(p_origin), btrim(p_destination),
    coalesce(p_origin_area, ''), coalesce(p_destination_area, ''),
    p_ride_date, p_ride_time, community_time_zone,
    p_seats_total, p_seats_total,
    p_price, p_ride_type, coalesce(p_description, ''),
    coalesce(p_approval_required, false), 'active'
  )
  returning id into ride_id;
  return ride_id;
end;
$$;

create function public.request_ride(
  p_ride_id uuid,
  p_seats integer default 1
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  ride_row public.rides%rowtype;
  new_request_id uuid;
  request_status text;
  passenger_name text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_seats is null or p_seats < 1 or p_seats > 8 then
    raise exception 'Requested seat count is invalid';
  end if;

  select * into ride_row from public.rides
  where id = p_ride_id for update;
  if not found or ride_row.status not in ('active', 'full') then
    raise exception 'Ride is unavailable';
  end if;
  if public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) <= clock_timestamp() then
    raise exception 'Ride has already departed';
  end if;
  if ride_row.driver_id = auth.uid()
     or ride_row.ride_type = 'parcels'
     or not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'This ride cannot be requested by this user';
  end if;
  if p_seats > ride_row.seats_total then
    raise exception 'Requested seat count exceeds ride capacity';
  end if;

  perform public.expire_ride_waitlist_seat(ride_row.id);
  select * into ride_row
  from public.rides where id = p_ride_id;
  if ride_row.status not in ('active', 'full')
     or public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) <= clock_timestamp() then
    raise exception 'Ride is no longer available';
  end if;

  if exists (
    select 1 from public.ride_join_requests r
    where r.ride_id = p_ride_id
      and r.passenger_id = auth.uid()
      and r.status in ('pending', 'approved', 'joined', 'waiting')
  ) then
    raise exception 'An active request already exists';
  end if;

  if ride_row.seats_available >= p_seats then
    request_status := case when ride_row.approval_required
      then 'pending' else 'joined' end;
  else
    request_status := 'waiting';
  end if;

  insert into public.ride_join_requests (
    ride_id, community_id, passenger_id, seats, status
  )
  values (
    ride_row.id, ride_row.community_id, auth.uid(), p_seats, request_status
  )
  returning id into new_request_id;

  select name into passenger_name
  from public.profiles where id = auth.uid();

  if request_status = 'waiting' then
    insert into public.ride_waitlist (
      request_id, ride_id, community_id, passenger_id, queue_position
    )
    select new_request_id, ride_row.id, ride_row.community_id, auth.uid(),
      coalesce(max(queue_position), 0) + 1
    from public.ride_waitlist
    where ride_id = ride_row.id;
    perform public.create_notification(
      auth.uid(), ride_row.community_id, 'ride_waitlist_joined',
      'Added to the waiting list',
      'We will notify you if a seat becomes available.',
      '/rides/' || ride_row.id::text
    );
  elsif request_status = 'joined' then
    update public.rides
    set seats_available = seats_available - p_seats
    where id = ride_row.id;
    perform public.create_notification(
      ride_row.driver_id, ride_row.community_id, 'ride_passenger_joined',
      'A passenger joined your ride',
      coalesce(passenger_name, 'A passenger') || ' joined without driver approval.',
      '/rides/' || ride_row.id::text
    );
  else
    perform public.create_notification(
      ride_row.driver_id, ride_row.community_id, 'ride_join_requested',
      'New ride join request',
      coalesce(passenger_name, 'A passenger') || ' requested to join your ride.',
      '/rides/' || ride_row.id::text
    );
  end if;

  return new_request_id;
end;
$$;

create function public.decide_ride_request(
  p_request_id uuid,
  p_approved boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_row public.ride_join_requests%rowtype;
  ride_row public.rides%rowtype;
  next_status text;
begin
  if p_approved is null then
    raise exception 'Approval decision is required';
  end if;

  select * into request_row
  from public.ride_join_requests where id = p_request_id;
  if not found then
    raise exception 'Ride request not found';
  end if;

  select * into ride_row
  from public.rides where id = request_row.ride_id for update;
  select * into request_row
  from public.ride_join_requests where id = p_request_id for update;
  if not found then
    raise exception 'Ride request not found';
  end if;
  if ride_row.driver_id <> auth.uid()
     or not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'Only the approved ride driver can decide this request';
  end if;
  if request_row.status <> 'pending' then
    raise exception 'Ride request is no longer pending';
  end if;
  if public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) <= clock_timestamp() then
    raise exception 'Ride has already departed';
  end if;

  if not p_approved then
    update public.ride_join_requests set status = 'rejected'
    where id = request_row.id;
    next_status := 'rejected';
  elsif ride_row.status in ('active', 'full')
        and ride_row.seats_available >= request_row.seats then
    update public.ride_join_requests set status = 'approved'
    where id = request_row.id;
    update public.rides
    set seats_available = seats_available - request_row.seats
    where id = ride_row.id;
    next_status := 'approved';
  else
    update public.ride_join_requests set status = 'waiting'
    where id = request_row.id;
    insert into public.ride_waitlist (
      request_id, ride_id, community_id, passenger_id, queue_position
    )
    select request_row.id, ride_row.id, ride_row.community_id,
      request_row.passenger_id, coalesce(max(queue_position), 0) + 1
    from public.ride_waitlist
    where ride_id = ride_row.id;
    next_status := 'waiting';
  end if;

  perform public.create_notification(
    request_row.passenger_id,
    ride_row.community_id,
    case next_status when 'approved' then 'ride_request_approved'
      when 'waiting' then 'ride_waitlist_joined'
      else 'ride_request_rejected' end,
    case next_status when 'approved' then 'Ride request approved'
      when 'waiting' then 'Added to the waiting list'
      else 'Ride request rejected' end,
    case next_status when 'approved' then 'Your seat in the ride is reserved.'
      when 'waiting' then 'The ride is full; we will notify you if a seat opens.'
      else 'The driver declined your request.' end,
    '/rides/' || ride_row.id::text
  );
end;
$$;

create function public.confirm_waitlist_seat(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_row public.ride_join_requests%rowtype;
  waitlist_row public.ride_waitlist%rowtype;
  ride_row public.rides%rowtype;
begin
  select * into request_row
  from public.ride_join_requests
  where id = p_request_id and passenger_id = auth.uid();
  if not found then
    raise exception 'Waiting-list request not found';
  end if;
  select * into ride_row
  from public.rides where id = request_row.ride_id for update;
  select * into request_row
  from public.ride_join_requests
  where id = p_request_id and passenger_id = auth.uid()
  for update;
  if not found then
    raise exception 'Waiting-list request not found';
  end if;
  select * into waitlist_row
  from public.ride_waitlist
  where request_id = request_row.id for update;

  if request_row.status <> 'waiting'
     or waitlist_row.status is distinct from 'notified'
     or waitlist_row.notified_at <= clock_timestamp() - interval '15 minutes'
     or ride_row.status not in ('active', 'full')
     or public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) <= clock_timestamp()
     or not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'No seat is currently reserved for this request';
  end if;

  update public.ride_waitlist
  set status = 'accepted', notified_at = null
  where id = waitlist_row.id;
  update public.ride_join_requests
  set status = 'joined'
  where id = request_row.id;
  perform public.create_notification(
    ride_row.driver_id, ride_row.community_id, 'ride_waitlist_confirmed',
    'A passenger confirmed a seat',
    'A waiting-list passenger confirmed a place in your ride.',
    '/rides/' || ride_row.id::text
  );
  perform public.notify_next_ride_waiter(ride_row.id);
end;
$$;

create function public.cancel_ride_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  request_row public.ride_join_requests%rowtype;
  waitlist_row public.ride_waitlist%rowtype;
  ride_row public.rides%rowtype;
  release_seats integer := 0;
begin
  select * into request_row
  from public.ride_join_requests
  where id = p_request_id and passenger_id = auth.uid();
  if not found then
    raise exception 'Ride request not found';
  end if;
  select * into ride_row
  from public.rides where id = request_row.ride_id for update;
  select * into request_row
  from public.ride_join_requests
  where id = p_request_id and passenger_id = auth.uid()
  for update;
  if not found then
    raise exception 'Ride request not found';
  end if;
  if request_row.status not in ('pending', 'approved', 'joined', 'waiting') then
    raise exception 'Ride request cannot be cancelled';
  end if;

  if request_row.status in ('approved', 'joined') then
    release_seats := request_row.seats;
  elsif request_row.status = 'waiting' then
    select * into waitlist_row
    from public.ride_waitlist
    where request_id = request_row.id for update;
    if waitlist_row.status = 'notified' then
      release_seats := request_row.seats;
    end if;
    update public.ride_waitlist
    set status = 'cancelled', notified_at = null
    where request_id = request_row.id
      and status in ('waiting', 'notified');
  end if;

  update public.ride_join_requests
  set status = 'cancelled'
  where id = request_row.id;
  if release_seats > 0 and ride_row.status in ('active', 'full') then
    update public.rides
    set seats_available = least(seats_total, seats_available + release_seats)
    where id = ride_row.id;
    perform public.notify_next_ride_waiter(ride_row.id);
  end if;
end;
$$;

create function public.cancel_ride(p_ride_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  ride_row public.rides%rowtype;
  request_row record;
begin
  select * into ride_row
  from public.rides where id = p_ride_id for update;
  if not found or ride_row.driver_id <> auth.uid()
     or not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'Only the approved ride driver can cancel this ride';
  end if;
  if ride_row.status not in ('active', 'full') then
    raise exception 'Ride is no longer cancellable';
  end if;

  update public.rides set status = 'cancelled' where id = ride_row.id;
  update public.ride_waitlist
  set status = 'cancelled', notified_at = null
  where ride_id = ride_row.id
    and status in ('waiting', 'notified');

  for request_row in
    update public.ride_join_requests
    set status = 'cancelled'
    where ride_id = ride_row.id
      and status in ('pending', 'approved', 'joined', 'waiting')
    returning passenger_id
  loop
    perform public.create_notification(
      request_row.passenger_id,
      ride_row.community_id,
      'ride_cancelled',
      'Ride cancelled',
      'The driver cancelled the ride from ' || ride_row.origin ||
        ' to ' || ride_row.destination || '.',
      '/my-rides'
    );
  end loop;
end;
$$;

create function public.complete_ride(p_ride_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  ride_row public.rides%rowtype;
  request_row record;
begin
  select * into ride_row
  from public.rides where id = p_ride_id for update;
  if not found
     or ride_row.driver_id <> auth.uid()
     or ride_row.status not in ('active', 'full')
     or not public.is_approved_community_member(ride_row.community_id) then
    raise exception 'Only the approved ride driver can complete an active ride';
  end if;
  if public.community_local_datetime(
       ride_row.ride_date, ride_row.ride_time, ride_row.time_zone
     ) > clock_timestamp() then
    raise exception 'A ride cannot be completed before its scheduled time';
  end if;

  update public.rides set status = 'completed' where id = ride_row.id;
  update public.ride_waitlist
  set status = 'cancelled', notified_at = null
  where ride_id = ride_row.id and status in ('waiting', 'notified');

  for request_row in
    update public.ride_join_requests
    set status = 'cancelled'
    where ride_id = ride_row.id and status in ('pending', 'waiting')
    returning passenger_id
  loop
    perform public.create_notification(
      request_row.passenger_id,
      ride_row.community_id,
      'ride_completed',
      'Ride completed',
      'The scheduled ride has ended and your outstanding request was closed.',
      '/my-rides'
    );
  end loop;
end;
$$;

create function public.create_parcel_request(
  p_community_id uuid,
  p_origin text,
  p_destination text,
  p_pickup_address text,
  p_delivery_address text,
  p_pickup_date date,
  p_delivery_date date,
  p_description text,
  p_photo_path text,
  p_price numeric
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  parcel_id uuid;
  community_time_zone text;
begin
  if auth.uid() is null
     or not public.is_approved_community_member(p_community_id) then
    raise exception 'Approved community membership required';
  end if;
  select c.time_zone into community_time_zone
  from public.communities c
  where c.id = p_community_id and c.status = 'active';
  if p_pickup_date < (clock_timestamp() at time zone community_time_zone)::date
     or p_delivery_date < p_pickup_date then
    raise exception 'Parcel dates are invalid';
  end if;
  if nullif(btrim(p_photo_path), '') is not null
     and nullif(btrim(p_photo_path), '') !~* (
    '^' || p_community_id::text || '/' || auth.uid()::text ||
    '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$'
  ) then
    raise exception 'Parcel photo path must use the community/user-owned UUID path';
  end if;
  insert into public.parcel_requests (
    community_id, requester_id, time_zone, origin, destination, pickup_address,
    delivery_address, pickup_date, delivery_date, description, photo_path, price
  )
  values (
    p_community_id, auth.uid(), community_time_zone,
    btrim(p_origin), btrim(p_destination),
    btrim(p_pickup_address), btrim(p_delivery_address), p_pickup_date,
    p_delivery_date, btrim(p_description), nullif(btrim(p_photo_path), ''),
    p_price
  )
  returning id into parcel_id;
  return parcel_id;
end;
$$;

create function public.make_delivery_offer(
  p_parcel_id uuid,
  p_message text,
  p_price numeric,
  p_related_ride_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  parcel_row public.parcel_requests%rowtype;
  offer_id uuid;
  offering_name text;
begin
  select * into parcel_row
  from public.parcel_requests where id = p_parcel_id for update;
  if not found or parcel_row.status not in ('published', 'offer_received') then
    raise exception 'Parcel request is no longer accepting offers';
  end if;
  if parcel_row.requester_id = auth.uid()
     or not public.is_approved_community_member(parcel_row.community_id) then
    raise exception 'Approved community membership required to offer delivery';
  end if;
  if parcel_row.pickup_date < (
       clock_timestamp() at time zone parcel_row.time_zone
     )::date then
    raise exception 'Parcel pickup date has passed';
  end if;

  if p_related_ride_id is not null and not exists (
    select 1 from public.rides r
    where r.id = p_related_ride_id
      and r.community_id = parcel_row.community_id
      and r.driver_id = auth.uid()
      and r.status in ('active', 'full')
      and r.ride_type in ('parcels', 'both')
      and public.community_local_datetime(
        r.ride_date, r.ride_time, r.time_zone
      ) > clock_timestamp()
  ) then
    raise exception 'Related ride is not available for parcel delivery';
  end if;

  insert into public.delivery_offers (
    parcel_id, community_id, offering_user_id, related_ride_id, message, price
  )
  values (
    parcel_row.id, parcel_row.community_id, auth.uid(), p_related_ride_id,
    coalesce(p_message, ''), p_price
  )
  returning id into offer_id;

  update public.parcel_requests
  set status = 'offer_received'
  where id = parcel_row.id;
  select name into offering_name from public.profiles where id = auth.uid();
  perform public.create_notification(
    parcel_row.requester_id, parcel_row.community_id,
    'parcel_delivery_offer_received', 'New delivery offer',
    coalesce(offering_name, 'A community member') || ' offered to deliver your parcel.',
    '/parcels/' || parcel_row.id::text
  );
  return offer_id;
end;
$$;

create function public.decide_delivery_offer(
  p_offer_id uuid,
  p_accepted boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  offer_row public.delivery_offers%rowtype;
  parcel_row public.parcel_requests%rowtype;
  other_offer record;
begin
  if p_accepted is null then
    raise exception 'Offer decision is required';
  end if;

  select * into offer_row
  from public.delivery_offers where id = p_offer_id;
  if not found then
    raise exception 'Delivery offer not found';
  end if;
  select * into parcel_row
  from public.parcel_requests where id = offer_row.parcel_id for update;
  select * into offer_row
  from public.delivery_offers where id = p_offer_id for update;
  if not found then
    raise exception 'Delivery offer not found';
  end if;
  if parcel_row.requester_id <> auth.uid()
     or not public.is_approved_community_member(parcel_row.community_id) then
    raise exception 'Only the parcel requester can decide this offer';
  end if;
  if offer_row.status <> 'pending'
     or parcel_row.status not in ('published', 'offer_received') then
    raise exception 'Delivery offer is no longer pending';
  end if;
  if parcel_row.pickup_date < (
       clock_timestamp() at time zone parcel_row.time_zone
     )::date then
    raise exception 'Parcel pickup date has passed';
  end if;

  if p_accepted then
    update public.delivery_offers
    set status = 'accepted'
    where id = offer_row.id;
    update public.parcel_requests
    set status = 'offer_accepted'
    where id = parcel_row.id;

    for other_offer in
      update public.delivery_offers
      set status = 'rejected'
      where parcel_id = parcel_row.id
        and id <> offer_row.id
        and status = 'pending'
      returning offering_user_id
    loop
      perform public.create_notification(
        other_offer.offering_user_id, parcel_row.community_id,
        'parcel_offer_closed', 'Delivery offer closed',
        'The requester selected another delivery offer.',
        '/parcels/' || parcel_row.id::text
      );
    end loop;
    perform public.create_notification(
      offer_row.offering_user_id, parcel_row.community_id,
      'parcel_offer_accepted', 'Delivery offer accepted',
      'Coordinate pickup and update the parcel status when it is collected.',
      '/parcels/' || parcel_row.id::text
    );
  else
    update public.delivery_offers set status = 'rejected'
    where id = offer_row.id;
    update public.parcel_requests
    set status = case when exists (
      select 1 from public.delivery_offers o
      where o.parcel_id = parcel_row.id
        and o.id <> offer_row.id
        and o.status = 'pending'
    ) then 'offer_received' else 'published' end
    where id = parcel_row.id;
    perform public.create_notification(
      offer_row.offering_user_id, parcel_row.community_id,
      'parcel_offer_rejected', 'Delivery offer declined',
      'The requester declined your delivery offer.',
      '/parcels/' || parcel_row.id::text
    );
  end if;
end;
$$;

create function public.cancel_delivery_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  offer_row public.delivery_offers%rowtype;
  parcel_row public.parcel_requests%rowtype;
begin
  select * into offer_row
  from public.delivery_offers
  where id = p_offer_id and offering_user_id = auth.uid();
  if not found or offer_row.status <> 'pending' then
    raise exception 'Pending offer owned by the current user not found';
  end if;
  select * into parcel_row
  from public.parcel_requests where id = offer_row.parcel_id for update;
  select * into offer_row
  from public.delivery_offers
  where id = p_offer_id and offering_user_id = auth.uid()
  for update;
  if not found or offer_row.status <> 'pending' then
    raise exception 'Pending offer owned by the current user not found';
  end if;

  update public.delivery_offers set status = 'cancelled'
  where id = offer_row.id;
  if parcel_row.status = 'offer_received' and not exists (
    select 1 from public.delivery_offers o
    where o.parcel_id = parcel_row.id and o.status = 'pending'
  ) then
    update public.parcel_requests set status = 'published'
    where id = parcel_row.id;
  end if;
  perform public.create_notification(
    parcel_row.requester_id, parcel_row.community_id,
    'parcel_offer_cancelled', 'Delivery offer cancelled',
    'A delivery provider cancelled their offer.',
    '/parcels/' || parcel_row.id::text
  );
end;
$$;

create function public.cancel_parcel_request(p_parcel_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  parcel_row public.parcel_requests%rowtype;
  offer_row record;
begin
  select * into parcel_row
  from public.parcel_requests
  where id = p_parcel_id and requester_id = auth.uid()
  for update;
  if not found or parcel_row.status not in ('published', 'offer_received') then
    raise exception 'Parcel request cannot be cancelled';
  end if;
  update public.parcel_requests set status = 'cancelled'
  where id = parcel_row.id;
  for offer_row in
    update public.delivery_offers
    set status = 'cancelled'
    where parcel_id = parcel_row.id and status = 'pending'
    returning offering_user_id
  loop
    perform public.create_notification(
      offer_row.offering_user_id, parcel_row.community_id,
      'parcel_request_cancelled', 'Parcel request cancelled',
      'The requester cancelled the parcel request.',
      '/parcels/' || parcel_row.id::text
    );
  end loop;
end;
$$;

create function public.update_parcel_delivery_status(
  p_parcel_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  parcel_row public.parcel_requests%rowtype;
  accepted_provider uuid;
begin
  if p_status is null then
    raise exception 'Delivery status is required';
  end if;
  if p_status not in ('collected', 'delivered') then
    raise exception 'Invalid delivery status';
  end if;
  select * into parcel_row
  from public.parcel_requests where id = p_parcel_id for update;
  if not found then
    raise exception 'Parcel request not found';
  end if;
  select offering_user_id into accepted_provider
  from public.delivery_offers
  where parcel_id = parcel_row.id and status = 'accepted'
  for update;
  if accepted_provider is distinct from auth.uid()
     or not public.is_approved_community_member(parcel_row.community_id)
     or (p_status = 'collected' and parcel_row.status <> 'offer_accepted')
     or (p_status = 'delivered' and parcel_row.status <> 'collected') then
    raise exception 'Only the accepted provider can advance the delivery';
  end if;

  update public.parcel_requests set status = p_status
  where id = parcel_row.id;
  perform public.create_notification(
    parcel_row.requester_id, parcel_row.community_id,
    case p_status when 'collected' then 'parcel_collected' else 'parcel_delivered' end,
    case p_status when 'collected' then 'Parcel collected' else 'Parcel delivered' end,
    case p_status when 'collected' then 'The provider marked the parcel as collected.'
      else 'The delivery has been completed.' end,
    '/parcels/' || parcel_row.id::text
  );
end;
$$;

alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.communities enable row level security;
alter table public.community_memberships enable row level security;
alter table public.rides enable row level security;
alter table public.ride_join_requests enable row level security;
alter table public.ride_waitlist enable row level security;
alter table public.parcel_requests enable row level security;
alter table public.delivery_offers enable row level security;
alter table public.notifications enable row level security;

create policy profiles_select_self
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy platform_admins_no_client_access
  on public.platform_admins for all to authenticated
  using (false) with check (false);

create policy communities_select_approved_members
  on public.communities for select to authenticated
  using (
    public.is_platform_admin()
    or public.is_approved_community_member(id)
  );

create policy memberships_select_self_or_managers
  on public.community_memberships for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_platform_admin()
    or public.is_community_admin(community_id)
  );

create policy rides_select_approved_members
  on public.rides for select to authenticated
  using (public.is_approved_community_member(community_id));

create policy ride_join_requests_select_participants
  on public.ride_join_requests for select to authenticated
  using (
    (passenger_id = (select auth.uid())
      and public.is_approved_community_member(community_id))
    or public.can_manage_ride(ride_id, community_id)
  );

create policy ride_waitlist_select_passenger_or_managers
  on public.ride_waitlist for select to authenticated
  using (
    (passenger_id = (select auth.uid())
      and public.is_approved_community_member(community_id))
    or public.can_manage_ride(ride_id, community_id)
  );

create policy parcel_requests_select_approved_members
  on public.parcel_requests for select to authenticated
  using (public.is_approved_community_member(community_id));

create policy delivery_offers_select_approved_members
  on public.delivery_offers for select to authenticated
  using (public.is_approved_community_member(community_id));

create policy notifications_select_recipient
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
create policy notifications_update_read_state
  on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (
    recipient_id = (select auth.uid())
    and read_at is not null
  );

revoke all on public.profiles, public.platform_admins, public.communities,
  public.community_memberships, public.rides, public.ride_join_requests,
  public.ride_waitlist, public.parcel_requests, public.delivery_offers,
  public.notifications from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (name, phone, city, phone_visible, email_visible, city_visible)
  on public.profiles to authenticated;
grant select (id, name, city, time_zone, description, status, created_at, updated_at)
  on public.communities to authenticated;
grant select on public.community_memberships, public.rides,
  public.ride_join_requests, public.ride_waitlist, public.parcel_requests,
  public.delivery_offers, public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.platform_admins to service_role;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.sync_ride_capacity_status() from public, anon, authenticated;
revoke all on function public.handle_auth_user_profile() from public, anon, authenticated;
revoke all on function public.is_platform_admin() from public, anon, authenticated;
revoke all on function public.is_approved_community_member(uuid) from public, anon, authenticated;
revoke all on function public.is_community_admin(uuid) from public, anon, authenticated;
revoke all on function public.community_local_datetime(date, time, text)
  from public, anon, authenticated;
revoke all on function public.can_manage_ride(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_notification(uuid, uuid, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.notify_next_ride_waiter(uuid) from public, anon, authenticated;
revoke all on function public.expire_ride_waitlist_seat(uuid)
  from public, anon, authenticated, service_role;
revoke all on function public.get_community_profile(uuid, uuid) from public, anon, authenticated;
revoke all on function public.get_managed_community_details(uuid) from public, anon, authenticated;
revoke all on function public.request_community_membership(text) from public, anon, authenticated;
revoke all on function public.decide_community_membership(uuid, boolean) from public, anon, authenticated;
revoke all on function public.remove_community_member(uuid) from public, anon, authenticated;
revoke all on function public.assign_community_admin(uuid, uuid) from public, anon, authenticated;
revoke all on function public.create_community(text, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.update_community_as_platform_admin(uuid, text, text, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.update_managed_community_details(uuid, text, text)
  from public, anon, authenticated;
revoke all on function public.create_ride(uuid, text, text, text, text, date, time, integer, numeric, text, text, boolean)
  from public, anon, authenticated;
revoke all on function public.request_ride(uuid, integer) from public, anon, authenticated;
revoke all on function public.decide_ride_request(uuid, boolean) from public, anon, authenticated;
revoke all on function public.confirm_waitlist_seat(uuid) from public, anon, authenticated;
revoke all on function public.cancel_ride_request(uuid) from public, anon, authenticated;
revoke all on function public.cancel_ride(uuid) from public, anon, authenticated;
revoke all on function public.complete_ride(uuid) from public, anon, authenticated;
revoke all on function public.create_parcel_request(uuid, text, text, text, text, date, date, text, text, numeric)
  from public, anon, authenticated;
revoke all on function public.make_delivery_offer(uuid, text, numeric, uuid) from public, anon, authenticated;
revoke all on function public.decide_delivery_offer(uuid, boolean) from public, anon, authenticated;
revoke all on function public.cancel_delivery_offer(uuid) from public, anon, authenticated;
revoke all on function public.cancel_parcel_request(uuid) from public, anon, authenticated;
revoke all on function public.update_parcel_delivery_status(uuid, text) from public, anon, authenticated;

grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.is_approved_community_member(uuid) to authenticated;
grant execute on function public.is_community_admin(uuid) to authenticated;
grant execute on function public.community_local_datetime(date, time, text)
  to service_role;
grant execute on function public.can_manage_ride(uuid, uuid) to authenticated;
grant execute on function public.expire_ride_waitlist_seat(uuid)
  to authenticated, service_role;
grant execute on function public.get_community_profile(uuid, uuid) to authenticated;
grant execute on function public.get_managed_community_details(uuid) to authenticated;
grant execute on function public.request_community_membership(text) to authenticated;
grant execute on function public.decide_community_membership(uuid, boolean) to authenticated;
grant execute on function public.remove_community_member(uuid) to authenticated;
grant execute on function public.assign_community_admin(uuid, uuid) to authenticated;
grant execute on function public.create_community(text, text, text, text, text)
  to authenticated;
grant execute on function public.update_community_as_platform_admin(uuid, text, text, text, text, text, text)
  to authenticated;
grant execute on function public.update_managed_community_details(uuid, text, text)
  to authenticated;
grant execute on function public.create_ride(uuid, text, text, text, text, date, time, integer, numeric, text, text, boolean)
  to authenticated;
grant execute on function public.request_ride(uuid, integer) to authenticated;
grant execute on function public.decide_ride_request(uuid, boolean) to authenticated;
grant execute on function public.confirm_waitlist_seat(uuid) to authenticated;
grant execute on function public.cancel_ride_request(uuid) to authenticated;
grant execute on function public.cancel_ride(uuid) to authenticated;
grant execute on function public.complete_ride(uuid) to authenticated;
grant execute on function public.create_parcel_request(uuid, text, text, text, text, date, date, text, text, numeric)
  to authenticated;
grant execute on function public.make_delivery_offer(uuid, text, numeric, uuid)
  to authenticated;
grant execute on function public.decide_delivery_offer(uuid, boolean)
  to authenticated;
grant execute on function public.cancel_delivery_offer(uuid) to authenticated;
grant execute on function public.cancel_parcel_request(uuid) to authenticated;
grant execute on function public.update_parcel_delivery_status(uuid, text)
  to authenticated;
