-- ФудСейв Актау (FoodSave Aktau) — schema, security and seed data.
-- Run this whole file once in the Supabase SQL editor (Database -> SQL Editor -> New query).

-- ============ TABLES ============

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id),
  name text not null,
  address text not null,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

create table if not exists public.bags (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  date date not null default current_date,
  price integer not null check (price > 0),
  quantity_total integer not null check (quantity_total > 0),
  quantity_available integer not null check (quantity_available >= 0),
  pickup_window_start timestamptz not null,
  pickup_window_end timestamptz not null,
  description text not null default '',
  photo_url text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  bag_id uuid not null references public.bags (id) on delete cascade,
  customer_phone text not null,
  confirmation_code text not null unique,
  status text not null default 'reserved' check (status in ('reserved', 'picked_up', 'no_show')),
  created_at timestamptz not null default now()
);

create index if not exists bags_date_idx on public.bags (date);
create index if not exists bags_restaurant_idx on public.bags (restaurant_id);
create index if not exists reservations_bag_idx on public.reservations (bag_id);
create index if not exists reservations_phone_idx on public.reservations (customer_phone);

-- ============ ROW LEVEL SECURITY ============

alter table public.restaurants enable row level security;
alter table public.bags enable row level security;
alter table public.reservations enable row level security;

-- Everyone (anonymous customers included) can browse restaurants and bags.
create policy "restaurants are public" on public.restaurants
  for select using (true);

create policy "bags are public" on public.bags
  for select using (true);

-- A signed-in owner manages only their own restaurant's bags.
create policy "owners insert own bags" on public.bags
  for insert with check (
    restaurant_id in (select id from public.restaurants where owner_id = auth.uid())
  );

create policy "owners update own bags" on public.bags
  for update using (
    restaurant_id in (select id from public.restaurants where owner_id = auth.uid())
  );

create policy "owners delete own bags" on public.bags
  for delete using (
    restaurant_id in (select id from public.restaurants where owner_id = auth.uid())
  );

-- Owners see reservations on their own bags. Customers never read the table
-- directly — they go through the RPC functions below (security definer).
create policy "owners read own reservations" on public.reservations
  for select using (
    bag_id in (
      select b.id
      from public.bags b
      join public.restaurants r on r.id = b.restaurant_id
      where r.owner_id = auth.uid()
    )
  );

-- ============ FUNCTIONS (RPC) ============

-- Reserve one bag atomically: decrement stock, create the reservation,
-- return it (incl. the confirmation code). Raises SOLD_OUT when empty/expired.
create or replace function public.reserve_bag(p_bag_id uuid, p_phone text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_res public.reservations;
begin
  update bags
     set quantity_available = quantity_available - 1
   where id = p_bag_id
     and quantity_available > 0
     and pickup_window_end > now();
  if not found then
    raise exception 'SOLD_OUT';
  end if;

  -- 6-char hex code; retry on the (unlikely) collision.
  for i in 1..5 loop
    v_code := upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6));
    begin
      insert into reservations (bag_id, customer_phone, confirmation_code)
      values (p_bag_id, p_phone, v_code)
      returning * into v_res;
      exit;
    exception when unique_violation then
      if i = 5 then raise; end if;
    end;
  end loop;

  return row_to_json(v_res);
end;
$$;

-- Order history for a customer, looked up by phone.
create or replace function public.reservations_by_phone(p_phone text)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(t.j order by t.created_at desc), '[]'::json)
  from (
    select r.created_at,
           json_build_object(
             'id', r.id,
             'confirmation_code', r.confirmation_code,
             'status', r.status,
             'created_at', r.created_at,
             'bag', json_build_object(
               'id', b.id,
               'date', b.date,
               'price', b.price,
               'pickup_window_start', b.pickup_window_start,
               'pickup_window_end', b.pickup_window_end,
               'photo_url', b.photo_url,
               'restaurant', json_build_object(
                 'name', rest.name,
                 'address', rest.address,
                 'lat', rest.lat,
                 'lng', rest.lng
               )
             )
           ) as j
    from reservations r
    join bags b on b.id = r.bag_id
    join restaurants rest on rest.id = b.restaurant_id
    where r.customer_phone = p_phone
  ) t;
$$;

-- Mark a reservation picked up. Only works for the signed-in owner's bags.
create or replace function public.redeem_reservation(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations;
begin
  update reservations r
     set status = 'picked_up'
   where r.confirmation_code = upper(trim(p_code))
     and r.status = 'reserved'
     and r.bag_id in (
       select b.id
       from bags b
       join restaurants rt on rt.id = b.restaurant_id
       where rt.owner_id = auth.uid()
     )
  returning r.* into v_res;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  return row_to_json(v_res);
end;
$$;

grant execute on function public.reserve_bag(uuid, text) to anon, authenticated;
grant execute on function public.reservations_by_phone(text) to anon, authenticated;
grant execute on function public.redeem_reservation(text) to authenticated;

-- ============ SEED: REAL AKTAU VENUES ============
-- Names, addresses and coordinates from OpenStreetMap (© OpenStreetMap
-- contributors, ODbL). Fictional demo inventory — the venues are not
-- actually on the platform.

insert into public.restaurants (id, name, address, lat, lng) values
  ('00000000-0000-0000-0000-000000000001', 'Coffee BOOM', '14-й микрорайон, 58, Актау', 43.65831, 51.14432),
  ('00000000-0000-0000-0000-000000000002', 'COFFEE RIVER', '16-й микрорайон, 14/1, Актау', 43.66916, 51.15639),
  ('00000000-0000-0000-0000-000000000003', 'Traveler’s Coffee', 'Актау', 43.65814, 51.14444),
  ('00000000-0000-0000-0000-000000000004', 'Blur Specialty Coffee', 'проспект президента Республики Казахстан, Актау', 43.64235, 51.1617),
  ('00000000-0000-0000-0000-000000000055', 'Top-Stop', 'Приморский бульвар, 9/1, Актау', 43.64331, 51.15246),
  ('00000000-0000-0000-0000-000000000005', 'Coffee Like', 'Актау', 43.67379, 51.17763),
  ('00000000-0000-0000-0000-000000000006', 'Global Coffee', 'проспект президента Республики Казахстан, Актау', 43.64033, 51.16481),
  ('00000000-0000-0000-0000-000000000007', 'Zebra Coffee', 'Приморский бульвар, Актау', 43.6398, 51.15483),
  ('00000000-0000-0000-0000-000000000008', 'Coffee Corner', 'улица Нефтянников, Актау', 43.64037, 51.15558),
  ('00000000-0000-0000-0000-000000000009', 'Bulka', 'улица Нефтянников, Актау', 43.64031, 51.1557),
  ('00000000-0000-0000-0000-000000000010', 'Famous Bakery', 'Приморский бульвар, Актау', 43.63664, 51.15663),
  ('00000000-0000-0000-0000-000000000011', 'Тандырная пекарня', 'Толкын микрорайон, Актау', 43.6777, 51.17203),
  ('00000000-0000-0000-0000-000000000012', 'Печка лавочка (свежая выпечка)', 'проспект президента Республики Казахстан, 12, Актау', 43.64645, 51.15763),
  ('00000000-0000-0000-0000-000000000013', 'Bahandi', '7-й микрорайон, Актау', 43.64538, 51.15864),
  ('00000000-0000-0000-0000-000000000014', 'Salam Bro', 'проспект президента Республики Казахстан, Актау', 43.64577, 51.15825),
  ('00000000-0000-0000-0000-000000000015', 'Dodo Pizza', 'проспект президента Республики Казахстан, Актау', 43.63772, 51.16729),
  ('00000000-0000-0000-0000-000000000016', 'KFC', 'Актау', 43.67348, 51.17776),
  ('00000000-0000-0000-0000-000000000017', 'Burger King', 'проспект президента Республики Казахстан, Актау', 43.64787, 51.15624),
  ('00000000-0000-0000-0000-000000000018', 'Qazaq Ramen', 'проспект президента Республики Казахстан, Актау', 43.65103, 51.15307),
  ('00000000-0000-0000-0000-000000000019', 'Little Tokyo', '7-й микрорайон, Актау', 43.64525, 51.15367),
  ('00000000-0000-0000-0000-000000000020', 'Doneretto', 'Приморский бульвар, Актау', 43.64219, 51.15324),
  ('00000000-0000-0000-0000-000000000021', 'Nexxio Pizza', '9-й микрорайон, Актау', 43.64755, 51.15504),
  ('00000000-0000-0000-0000-000000000022', 'Rodnoi Burger', 'проспект президента Республики Казахстан, Актау', 43.64586, 51.15816),
  ('00000000-0000-0000-0000-000000000023', 'Бархан', '12-й микрорайон, Актау', 43.65889, 51.15376),
  ('00000000-0000-0000-0000-000000000024', 'Almaty Лагман No. 1', 'Приморский бульвар, Актау', 43.64127, 51.15366),
  ('00000000-0000-0000-0000-000000000025', '24 Food House', 'Приморский бульвар, Актау', 43.64117, 51.15378),
  ('00000000-0000-0000-0000-000000000026', 'Shanyraq', 'проспект президента Республики Казахстан, Актау', 43.64653, 51.15753),
  ('00000000-0000-0000-0000-000000000027', 'Tbiliso', 'улица Нефтянников, Актау', 43.6412, 51.1587),
  ('00000000-0000-0000-0000-000000000028', 'Merhaba', '16-й микрорайон, 6, Актау', 43.66653, 51.1556),
  ('00000000-0000-0000-0000-000000000029', 'Чайхана №1', '19-й микрорайон, 43, Актау', 43.67544, 51.15301),
  ('00000000-0000-0000-0000-000000000030', 'Актау Плов Центр', 'Приморский бульвар, Актау', 43.63926, 51.15617),
  ('00000000-0000-0000-0000-000000000031', 'Zird', 'Актау', 43.65334, 51.15334),
  ('00000000-0000-0000-0000-000000000032', 'Masari', 'Приморский бульвар, Актау', 43.64184, 51.15344),
  ('00000000-0000-0000-0000-000000000033', 'Дареджани', 'Актау', 43.66195, 51.14629),
  ('00000000-0000-0000-0000-000000000034', 'Morocco', '16-й микрорайон, Актау', 43.66927, 51.1561),
  ('00000000-0000-0000-0000-000000000035', 'Lanzhou', 'проспект президента Республики Казахстан, Актау', 43.63612, 51.16892),
  ('00000000-0000-0000-0000-000000000036', 'Ассорти', '5а-й микрорайон, Актау', 43.63759, 51.1547),
  ('00000000-0000-0000-0000-000000000037', 'Теремок', '15-й микрорайон, 62, Актау', 43.6606, 51.1407),
  ('00000000-0000-0000-0000-000000000038', 'Адмирал', '14-й микрорайон, Актау', 43.65163, 51.14392),
  ('00000000-0000-0000-0000-000000000039', 'Синоптик', 'Приморский бульвар, Актау', 43.64642, 51.14684),
  ('00000000-0000-0000-0000-000000000040', 'Dolphins', 'Актау', 43.64739, 51.15088),
  ('00000000-0000-0000-0000-000000000041', 'Маракеш', '1-й микрорайон, Актау', 43.62862, 51.18703),
  ('00000000-0000-0000-0000-000000000042', 'Кишлак', '14-й микрорайон, Актау', 43.65554, 51.14578),
  ('00000000-0000-0000-0000-000000000043', 'Космос', 'Строительная улица, Актау', 43.63478, 51.17653),
  ('00000000-0000-0000-0000-000000000044', 'Жетысу', 'Строительная улица, Актау', 43.62899, 51.16571),
  ('00000000-0000-0000-0000-000000000045', 'Tandir House', 'проспект президента Республики Казахстан, Актау', 43.64096, 51.16416),
  ('00000000-0000-0000-0000-000000000046', 'Istanbul', '7-й микрорайон, 1/3, Актау', 43.6423, 51.15392),
  ('00000000-0000-0000-0000-000000000047', 'Хива', 'микрорайон 6А, Актау', 43.64331, 51.17719),
  ('00000000-0000-0000-0000-000000000048', 'Saya sushi', '12-й микрорайон, Актау', 43.66155, 51.1473),
  ('00000000-0000-0000-0000-000000000049', 'Tongal house', '8-й микрорайон, 39А, Актау', 43.64431, 51.161),
  ('00000000-0000-0000-0000-000000000050', 'Шашлык маркет', '5-й микрорайон, 38/2, Актау', 43.63868, 51.15929),
  ('00000000-0000-0000-0000-000000000051', 'Махалля', '7-й микрорайон, 50/1, Актау', 43.64313, 51.15445),
  ('00000000-0000-0000-0000-000000000052', 'Керуен', '29-й микрорайон, Актау', 43.67271, 51.17411),
  ('00000000-0000-0000-0000-000000000053', 'Palazzo', 'Актау', 43.66845, 51.17157),
  ('00000000-0000-0000-0000-000000000054', 'чайхана Taryn', '19-й микрорайон, 8/4, Актау', 43.67453, 51.15794)
on conflict (id) do nothing;

-- Demo bags for TODAY with a pickup window that is open right now:
-- one bag per venue, price/quantity varied deterministically per venue.
-- Re-run just this block any day you want fresh demo listings.
insert into public.bags
  (restaurant_id, date, price, quantity_total, quantity_available,
   pickup_window_start, pickup_window_end, description, photo_url)
select
  r.id,
  current_date,
  600 + (abs(hashtext(r.id::text)) % 10) * 100,
  2 + abs(hashtext(r.id::text)) % 4,
  2 + abs(hashtext(r.id::text)) % 4,
  now() + interval '30 minutes' + (abs(hashtext(r.id::text)) % 4) * interval '15 minutes',
  now() + interval '3 hours' + (abs(hashtext(r.id::text)) % 3) * interval '1 hour',
  'Сюрприз-бокс с едой из меню заведения — состав зависит от остатков дня.',
  ''
from public.restaurants r
where not exists (
  select 1 from public.bags b where b.restaurant_id = r.id and b.date = current_date
);

-- ============ LINKING RESTAURANT LOGINS ============
-- 1. Supabase Dashboard -> Authentication -> Users -> Add user:
--    create an email+password user for the restaurant (e.g. dostar@foodsave.kz).
-- 2. Copy the new user's UUID and link it to the restaurant:
--
-- update public.restaurants
--    set owner_id = '<AUTH-USER-UUID>'
--  where name = 'Кафе «Достар»';
