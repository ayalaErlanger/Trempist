create function public.claim_platform_admin_bootstrap(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  perform pg_advisory_xact_lock(
    hashtext('trampist_platform_admin_bootstrap')
  );

  if exists (select 1 from public.platform_admins) then
    raise exception 'A platform administrator already exists';
  end;

  if not exists (
    select 1 from auth.users where id = p_user_id
  ) then
    raise exception 'Authentication user not found';
  end;

  insert into public.platform_admins (user_id)
  values (p_user_id);
end;
$$;

revoke all on function public.claim_platform_admin_bootstrap(uuid)
  from public, anon, authenticated;
grant execute on function public.claim_platform_admin_bootstrap(uuid)
  to service_role;
