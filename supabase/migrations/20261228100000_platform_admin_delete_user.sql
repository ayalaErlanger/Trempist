create function public.delete_user_as_platform_admin(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Platform administrator privileges required';
  end;

  if p_user_id = auth.uid() then
    raise exception 'A platform administrator cannot delete their own account';
  end;

  if not exists (
    select 1 from auth.users where id = p_user_id
  ) then
    raise exception 'Authentication user not found';
  end;

  -- Remove dependent records before deleting the profile and authentication
  -- account. Existing foreign keys intentionally use restrictive deletion.
  delete from public.ride_waitlist
  where passenger_id = p_user_id
     or ride_id in (
       select id from public.rides where driver_id = p_user_id
     );

  delete from public.delivery_offers
  where offering_user_id = p_user_id
     or parcel_id in (
       select id from public.parcel_requests where requester_id = p_user_id
     )
     or related_ride_id in (
       select id from public.rides where driver_id = p_user_id
     );

  delete from public.ride_join_requests
  where passenger_id = p_user_id
     or ride_id in (
       select id from public.rides where driver_id = p_user_id
     );

  delete from public.rides where driver_id = p_user_id;
  delete from public.parcel_requests where requester_id = p_user_id;
  delete from public.platform_admins where user_id = p_user_id;
  delete from public.profiles where id = p_user_id;

  delete from storage.objects
  where bucket_id = 'parcel-photos'
    and split_part(name, '/', 2) = p_user_id::text;

  delete from auth.users where id = p_user_id;
end;
$$;

revoke all on function public.delete_user_as_platform_admin(uuid)
  from public, anon, authenticated;
grant execute on function public.delete_user_as_platform_admin(uuid)
  to authenticated;
