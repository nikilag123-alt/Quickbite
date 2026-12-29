-- Run after 01_catalog.sql. One RPC saves parent + children in a transaction.
begin;
create table public.orders (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id),
 request_id uuid not null,
 customer_name text not null check (length(trim(customer_name)) between 2 and 80),
 phone text not null check (phone ~ '^[+0-9 ()-]{7,25}$' and length(regexp_replace(phone, '[^0-9]', '', 'g')) between 7 and 15),
 status text not null default 'pending' check (status in ('pending','preparing','completed','cancelled')),
 total_amount numeric(12,2) not null check (total_amount >= 0),
 created_at timestamptz not null default now(),
 unique(user_id, request_id)
);
create table public.order_items (
 id bigint generated always as identity primary key,
 order_id bigint not null references public.orders(id) on delete restrict,
 item_name text not null check (length(trim(item_name)) > 0),
 qty integer not null check (qty between 1 and 99),
 unit_price numeric(10,2) not null check (unit_price >= 0)
);
create index idx_order_items_order_id on public.order_items(order_id);
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
revoke all on public.orders, public.order_items from anon, authenticated;
grant select on public.orders, public.order_items to authenticated;
create policy "Customers read own orders" on public.orders for select to authenticated using (user_id = (select auth.uid()));
create policy "Customers read own items" on public.order_items for select to authenticated using (
 exists (select 1 from public.orders o where o.id = order_items.order_id and o.user_id = (select auth.uid()))
);

-- No browser writes directly to either table. The function verifies the caller,
-- uses catalog prices, and either commits both tables or rolls back both.
create function public.place_order(p_request_id uuid, p_customer_name text, p_phone text, p_items jsonb)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
 caller uuid := auth.uid();
 saved_id bigint;
 entry record;
 catalog record;
 snapshots jsonb := '[]'::jsonb;
 bill numeric(12,2) := 0;
begin
 if caller is null then raise exception 'Sign in first'; end if;
 if p_request_id is null then raise exception 'Missing checkout request ID'; end if;
 -- A retry or simultaneous tab with the same cart ID returns the existing order.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(caller::text || p_request_id::text, 0));
 select id into saved_id from public.orders where user_id = caller and request_id = p_request_id;
 if found then return saved_id; end if;
 if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid cart'; end if;
 if jsonb_array_length(p_items) not between 1 and 50 then raise exception 'Cart must contain 1 to 50 items'; end if;
 if (select count(distinct x.item_id) from jsonb_to_recordset(p_items) as x(item_id bigint, qty integer)) <> jsonb_array_length(p_items) then
   raise exception 'Invalid or repeated menu item';
 end if;
 for entry in select x.item_id, x.qty, x.expected_price from jsonb_to_recordset(p_items) as x(item_id bigint, qty integer, expected_price numeric) order by x.item_id loop
   if entry.qty is null or entry.qty not between 1 and 99 then raise exception 'Invalid quantity'; end if;
   select name, price into catalog from public.items where id = entry.item_id and is_available and not is_archived for share;
   if not found then raise exception 'A menu item is no longer available. Refresh the menu.'; end if;
   if entry.expected_price is distinct from catalog.price then raise exception 'A price changed. Refresh your bag before checkout.'; end if;
   bill := bill + catalog.price * entry.qty;
   snapshots := snapshots || jsonb_build_array(jsonb_build_object('item_name', catalog.name, 'qty', entry.qty, 'unit_price', catalog.price));
 end loop;
 insert into public.orders (user_id, request_id, customer_name, phone, total_amount)
 values (caller, p_request_id, trim(p_customer_name), trim(p_phone), bill) returning id into saved_id;
 insert into public.order_items (order_id, item_name, qty, unit_price)
 select saved_id, x.item_name, x.qty, x.unit_price from jsonb_to_recordset(snapshots) as x(item_name text, qty integer, unit_price numeric);
 return saved_id;
end;
$$;
revoke all on function public.place_order(uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.place_order(uuid,text,text,jsonb) to authenticated;
commit;
