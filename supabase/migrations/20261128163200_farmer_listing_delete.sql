create or replace function public.delete_listing(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_listing_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in before deleting a harvest listing.';
  end if;

  select harvest_listings.id
  into v_listing_id
  from public.harvest_listings
  join public.farmers on farmers.id = harvest_listings.farmer_id
  where harvest_listings.id = p_listing_id
    and farmers.profile_id = v_user_id
  for update of harvest_listings;

  if not found then
    raise exception 'Harvest listing not found or access denied.';
  end if;

  if exists (
    select 1
    from public.bookings
    where listing_id = v_listing_id
  ) then
    raise exception 'A listing with booking history cannot be deleted.';
  end if;

  delete from public.harvest_listings
  where id = v_listing_id;
end;
$$;

revoke all on function public.delete_listing(uuid) from public, anon;
grant execute on function public.delete_listing(uuid) to authenticated;
