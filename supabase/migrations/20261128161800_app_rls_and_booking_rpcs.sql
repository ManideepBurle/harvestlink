revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.farmers from public, anon, authenticated;
revoke all on table public.harvest_listings from public, anon, authenticated;
revoke all on table public.bookings from public, anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;

grant select on table public.farmers to anon, authenticated;
grant insert, update on table public.farmers to authenticated;

grant select on table public.harvest_listings to anon, authenticated;
grant insert, update on table public.harvest_listings to authenticated;

grant select on table public.bookings to authenticated;
grant update (status) on table public.bookings to authenticated;

alter table public.profiles enable row level security;
alter table public.farmers enable row level security;
alter table public.harvest_listings enable row level security;
alter table public.bookings enable row level security;

create or replace view public.farmer_public_profiles
with (security_barrier = true)
as
select profiles.id, profiles.full_name
from public.profiles
join public.farmers on farmers.profile_id = profiles.id;

revoke all on table public.farmer_public_profiles from public, anon, authenticated;
grant select on table public.farmer_public_profiles to anon, authenticated;

drop policy if exists "Public can view farmer names" on public.profiles;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Public can view farmers" on public.farmers;
create policy "Public can view farmers"
on public.farmers
for select
to anon, authenticated
using (true);

drop policy if exists "Farmers can create their own farmer profile" on public.farmers;
create policy "Farmers can create their own farmer profile"
on public.farmers
for insert
to authenticated
with check ((select auth.uid()) = profile_id);

drop policy if exists "Farmers can update their own farmer profile" on public.farmers;
create policy "Farmers can update their own farmer profile"
on public.farmers
for update
to authenticated
using ((select auth.uid()) = profile_id)
with check ((select auth.uid()) = profile_id);

drop policy if exists "Public can view harvest listings" on public.harvest_listings;
create policy "Public can view harvest listings"
on public.harvest_listings
for select
to anon, authenticated
using (true);

drop policy if exists "Farmers can create their own harvest listings" on public.harvest_listings;
create policy "Farmers can create their own harvest listings"
on public.harvest_listings
for insert
to authenticated
with check (
  exists (
    select 1
    from public.farmers
    where farmers.id = harvest_listings.farmer_id
      and farmers.profile_id = (select auth.uid())
  )
);

drop policy if exists "Farmers can update their own harvest listings" on public.harvest_listings;
create policy "Farmers can update their own harvest listings"
on public.harvest_listings
for update
to authenticated
using (
  exists (
    select 1
    from public.farmers
    where farmers.id = harvest_listings.farmer_id
      and farmers.profile_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.farmers
    where farmers.id = harvest_listings.farmer_id
      and farmers.profile_id = (select auth.uid())
  )
);

drop policy if exists "Users can view their own bookings" on public.bookings;
create policy "Users can view their own bookings"
on public.bookings
for select
to authenticated
using (
  buyer_id = (select auth.uid())
  or exists (
    select 1
    from public.harvest_listings
    join public.farmers on farmers.id = harvest_listings.farmer_id
    where harvest_listings.id = bookings.listing_id
      and farmers.profile_id = (select auth.uid())
  )
);

drop policy if exists "Farmers can update bookings for their listings" on public.bookings;
create policy "Farmers can update bookings for their listings"
on public.bookings
for update
to authenticated
using (
  exists (
    select 1
    from public.harvest_listings
    join public.farmers on farmers.id = harvest_listings.farmer_id
    where harvest_listings.id = bookings.listing_id
      and farmers.profile_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.harvest_listings
    join public.farmers on farmers.id = harvest_listings.farmer_id
    where harvest_listings.id = bookings.listing_id
      and farmers.profile_id = (select auth.uid())
  )
);

create or replace function public.create_booking(
  p_listing_id uuid,
  p_quantity_kg numeric,
  p_buyer_name text,
  p_buyer_email text,
  p_pickup_or_delivery_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_price_per_kg numeric;
  v_booking_id uuid;
  v_buyer_name text := btrim(p_buyer_name);
  v_buyer_email text := lower(btrim(p_buyer_email));
begin
  if v_buyer_id is null then
    raise exception 'Sign in before placing a pre-order.';
  end if;

  if p_quantity_kg is null or p_quantity_kg <= 0 or p_quantity_kg <> trunc(p_quantity_kg) then
    raise exception 'Booking quantity must be a positive whole number.';
  end if;

  if v_buyer_name is null or v_buyer_name = ''
      or v_buyer_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid buyer name and email address.';
  end if;

  update public.harvest_listings
  set available_kg = available_kg - p_quantity_kg
  where id = p_listing_id
    and available_kg >= p_quantity_kg
  returning price_per_kg into v_price_per_kg;

  if not found then
    raise exception 'This harvest listing is no longer available in the requested quantity.';
  end if;

  insert into public.bookings (
    listing_id,
    buyer_id,
    buyer_name,
    buyer_email,
    quantity_kg,
    total_price,
    status,
    pickup_or_delivery_note
  )
  values (
    p_listing_id,
    v_buyer_id,
    v_buyer_name,
    v_buyer_email,
    p_quantity_kg,
    round(p_quantity_kg * v_price_per_kg, 2),
    'pending',
    nullif(btrim(p_pickup_or_delivery_note), '')
  )
  returning id into v_booking_id;

  return v_booking_id;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_buyer_id uuid;
  v_listing_id uuid;
  v_quantity_kg numeric;
  v_status text;
begin
  if v_user_id is null then
    raise exception 'Sign in before cancelling a booking.';
  end if;

  select buyer_id, listing_id, quantity_kg, status
  into v_buyer_id, v_listing_id, v_quantity_kg, v_status
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found.';
  end if;

  if v_buyer_id <> v_user_id and not exists (
    select 1
    from public.harvest_listings
    join public.farmers on farmers.id = harvest_listings.farmer_id
    where harvest_listings.id = v_listing_id
      and farmers.profile_id = v_user_id
  ) then
    raise exception 'You are not allowed to cancel this booking.';
  end if;

  if v_status not in ('pending', 'confirmed') then
    raise exception 'Only pending or confirmed bookings can be cancelled.';
  end if;

  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id;

  update public.harvest_listings
  set available_kg = least(yield_kg, available_kg + v_quantity_kg)
  where id = v_listing_id;

  return p_booking_id;
end;
$$;

revoke all on function public.create_booking(uuid, numeric, text, text, text) from public, anon;
revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.create_booking(uuid, numeric, text, text, text) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
