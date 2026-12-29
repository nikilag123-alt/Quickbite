-- Run after 02_checkout.sql. Only the database owner can edit admin_users.
begin;
create table if not exists public.admin_users (
 id uuid primary key references auth.users(id) on delete cascade,
 email text unique
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select (id) on public.admin_users to authenticated;
create policy "Read own admin membership" on public.admin_users for select to authenticated using (id = (select auth.uid()));

create policy "Admins read all orders" on public.orders for select to authenticated using (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
);
create policy "Admins read all order items" on public.order_items for select to authenticated using (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
);
grant update (status) on public.orders to authenticated;
create policy "Admins update order status" on public.orders for update to authenticated using (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
) with check (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
);
create policy "Admins read archived catalog" on public.items for select to authenticated using (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
);
grant update (is_available, is_archived) on public.items to authenticated;
create policy "Admins manage stock and archives" on public.items for update to authenticated using (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
) with check (
 exists (select 1 from public.admin_users a where a.id = (select auth.uid()))
);
-- Search both ID and name with a single ilike; never pass client SQL.
alter table public.orders add column search_text text generated always as (id::text || ' ' || customer_name) stored;
create index idx_orders_user_id on public.orders(user_id);
create index idx_orders_status on public.orders(status);
commit;

-- Owner ONLY: copy the admin account UUID from Authentication > Users.
-- Uncomment and replace the UUID after creating the separate admin account.
-- insert into public.admin_users(id) values ('00000000-0000-0000-0000-000000000000');
