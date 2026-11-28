grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.farmers to authenticated;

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

drop policy if exists "Farmers can view their own farmer profile" on public.farmers;
create policy "Farmers can view their own farmer profile"
on public.farmers
for select
to authenticated
using ((select auth.uid()) = profile_id);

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
