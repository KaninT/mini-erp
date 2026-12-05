create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique
    check (username ~ '^[a-z0-9][a-z0-9_.-]{2,31}$'),
  email text,
  password_hash text,
  display_name text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists app_users_email_lower_idx
  on public.app_users (lower(email))
  where email is not null;

create table if not exists public.app_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  user_id uuid not null references public.app_users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists app_sessions_user_id_idx on public.app_sessions (user_id);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  code text not null check (length(trim(code)) > 0),
  name text not null check (length(trim(name)) > 0),
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, code)
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  receipt_number text not null check (length(trim(receipt_number)) > 0),
  items jsonb not null check (
    jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0
  ),
  total numeric(12, 2) not null check (total >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, receipt_number)
);

create table if not exists public.sample_products (
  code text primary key check (length(trim(code)) > 0),
  name text not null check (length(trim(name)) > 0),
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null check (stock >= 0)
);

insert into public.sample_products (code, name, price, stock)
values
  ('P001', 'กาแฟคั่วบด', 180, 12),
  ('P002', 'แก้วเก็บความเย็น', 320, 4),
  ('P003', 'ถุงผ้ารักษ์โลก', 95, 18),
  ('P004', 'เมล็ดกาแฟอาราบิก้า', 250, 3),
  ('P005', 'ดริปเปอร์เซรามิก', 420, 7)
on conflict (code) do update
set name = excluded.name,
    price = excluded.price,
    stock = excluded.stock;

alter table public.products alter column user_id drop default;
alter table public.sales alter column user_id drop default;
alter table public.products drop constraint if exists products_user_id_fkey;
alter table public.products drop constraint if exists products_user_id_app_users_fkey;
alter table public.sales drop constraint if exists sales_user_id_fkey;
alter table public.sales drop constraint if exists sales_user_id_app_users_fkey;
alter table public.products
  add constraint products_user_id_app_users_fkey
  foreign key (user_id) references public.app_users (id) on delete cascade not valid;
alter table public.sales
  add constraint sales_user_id_app_users_fkey
  foreign key (user_id) references public.app_users (id) on delete cascade not valid;

create index if not exists products_user_id_idx on public.products (user_id);
create index if not exists sales_user_created_at_idx
  on public.sales (user_id, created_at desc);

alter table public.app_users enable row level security;
alter table public.app_sessions enable row level security;
alter table public.products enable row level security;
alter table public.sales enable row level security;
alter table public.sample_products enable row level security;

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_auth_user();

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in ('app_users', 'app_sessions', 'products', 'sales', 'sample_products')
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end;
$$;

revoke all on public.app_users, public.app_sessions, public.products, public.sales,
  public.sample_products from public, anon, authenticated;
do $$
begin
  if to_regclass('public.users') is not null then
    execute 'drop policy if exists users_select_own on public.users';
    execute 'revoke all on table public.users from public, anon, authenticated';
  end if;
end;
$$;
drop function if exists public.initialize_store(jsonb, jsonb);
drop function if exists public.create_sale(jsonb, text);

grant usage on schema public to service_role;
grant select, insert, update, delete on public.app_users, public.app_sessions,
  public.products, public.sales to service_role;
grant select on public.sample_products to service_role;

create or replace function public.initialize_store(
  p_user_id uuid,
  p_products jsonb,
  p_sales jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  product_data jsonb;
  sale_data jsonb;
  products_to_insert jsonb;
begin
  if p_user_id is null then
    raise exception 'App user is required';
  end if;

  if jsonb_typeof(p_products) is distinct from 'array'
    or jsonb_typeof(p_sales) is distinct from 'array' then
    raise exception 'Initial store data must be arrays';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 0)
  );

  if exists (
    select 1 from public.products where user_id = p_user_id
    union all
    select 1 from public.sales where user_id = p_user_id
  ) then
    return;
  end if;

  products_to_insert := p_products;
  if jsonb_array_length(p_products) = 0 and jsonb_array_length(p_sales) = 0 then
    select coalesce(
      pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'id', code,
          'name', name,
          'price', price,
          'stock', stock
        ) order by code
      ),
      '[]'::jsonb
    )
    into products_to_insert
    from public.sample_products;
  end if;

  for product_data in select value from jsonb_array_elements(products_to_insert)
  loop
    insert into public.products (user_id, code, name, price, stock)
    values (
      p_user_id,
      product_data ->> 'id',
      product_data ->> 'name',
      (product_data ->> 'price')::numeric,
      (product_data ->> 'stock')::integer
    );
  end loop;

  for sale_data in select value from jsonb_array_elements(p_sales)
  loop
    insert into public.sales (user_id, receipt_number, items, total, created_at)
    values (
      p_user_id,
      sale_data ->> 'id',
      sale_data -> 'items',
      (sale_data ->> 'total')::numeric,
      (sale_data ->> 'createdAt')::timestamptz
    );
  end loop;
end;
$$;

create or replace function public.create_sale(
  p_user_id uuid,
  p_items jsonb,
  p_receipt_number text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  item_data jsonb;
  product_record public.products%rowtype;
  saved_sale public.sales%rowtype;
  item_product_id uuid;
  item_quantity integer;
  sale_total numeric(12, 2) := 0;
  sale_items jsonb := '[]'::jsonb;
begin
  if p_user_id is null then
    raise exception 'App user is required';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) = 0 then
    raise exception 'A sale must contain at least one item';
  end if;

  if p_receipt_number is null or length(trim(p_receipt_number)) = 0 then
    raise exception 'Receipt number is required';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as entry(value)
    group by entry.value ->> 'product_id'
    having count(*) > 1
  ) then
    raise exception 'Duplicate products are not allowed in a sale';
  end if;

  for item_data in select value from jsonb_array_elements(p_items)
  loop
    item_product_id := (item_data ->> 'product_id')::uuid;
    item_quantity := (item_data ->> 'quantity')::integer;
    if item_product_id is null then
      raise exception 'Product id is required';
    end if;
    if item_quantity is null or item_quantity < 1 then
      raise exception 'Sale quantities must be positive integers';
    end if;

    select * into product_record
    from public.products
    where id = item_product_id and user_id = p_user_id
    for update;

    if not found then
      raise exception 'Product not found';
    end if;
    if product_record.stock < item_quantity then
      raise exception 'Insufficient stock for product %', product_record.code;
    end if;

    update public.products
    set stock = stock - item_quantity
    where id = product_record.id;

    sale_total := sale_total + product_record.price * item_quantity;
    sale_items := sale_items || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object(
        'productId', product_record.id::text,
        'name', product_record.name,
        'price', product_record.price,
        'quantity', item_quantity
      )
    );
  end loop;

  insert into public.sales (user_id, receipt_number, items, total)
  values (p_user_id, p_receipt_number, sale_items, sale_total)
  returning * into saved_sale;

  return pg_catalog.to_jsonb(saved_sale);
end;
$$;

revoke all on function public.initialize_store(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.initialize_store(uuid, jsonb, jsonb) to service_role;

revoke all on function public.create_sale(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.create_sale(uuid, jsonb, text) to service_role;
