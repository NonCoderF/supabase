create extension if not exists pgcrypto;

create table if not exists public.food_products (
  id uuid primary key default gen_random_uuid(),
  brand text,
  product_name text not null,
  normalized_name text not null,
  variant text,
  barcode text,
  country text,
  package_size numeric,
  package_unit text,
  nutrition_json jsonb not null default '{}'::jsonb,
  nutrition_basis text not null default 'unknown' check (nutrition_basis in ('per_100g','per_100ml','per_serving','unknown')),
  verification_status text not null default 'unverified' check (verification_status in ('verified','probable','unverified','not_found')),
  source_urls jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists food_products_barcode_uq on public.food_products(barcode) where barcode is not null and barcode <> '';
alter table public.food_products add column if not exists identity_key text generated always as (normalized_name || '|' || coalesce(brand, '') || '|' || coalesce(variant, '') || '|' || coalesce(country, '')) stored;
create unique index if not exists food_products_identity_uq on public.food_products(identity_key);
create index if not exists food_products_name_idx on public.food_products using gin (to_tsvector('simple', normalized_name));

create table if not exists public.api_consumers (
  id uuid primary key default gen_random_uuid(),
  api_key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_active_at timestamptz,
  total_requests bigint not null default 0,
  quota_day date not null default current_date,
  daily_requests integer not null default 0,
  status text not null default 'active' check (status in ('active','revoked'))
);

create table if not exists public.api_requests (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid references public.api_consumers(id) on delete set null,
  ip_hash text,
  product_id uuid references public.food_products(id) on delete set null,
  image_hash text,
  cache_hit boolean not null default false,
  openai_used boolean not null default false,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  web_search_calls integer not null default 0,
  estimated_cost_usd numeric(12,8) not null default 0,
  response_status integer not null,
  processing_time_ms integer,
  created_at timestamptz not null default now()
);

create index if not exists api_requests_created_idx on public.api_requests(created_at);
create index if not exists api_requests_image_hash_idx on public.api_requests(image_hash) where image_hash is not null;

alter table public.food_products enable row level security;
alter table public.api_consumers enable row level security;
alter table public.api_requests enable row level security;

drop policy if exists food_products_no_anon_read on public.food_products;
drop policy if exists api_consumers_no_anon_read on public.api_consumers;
drop policy if exists api_requests_no_anon_read on public.api_requests;
create policy food_products_no_anon_read on public.food_products for all to anon using (false) with check (false);
create policy api_consumers_no_anon_read on public.api_consumers for all to anon using (false) with check (false);
create policy api_requests_no_anon_read on public.api_requests for all to anon using (false) with check (false);

create or replace function public.consume_food_nutrition_quota(p_consumer_id uuid, p_global_limit integer, p_consumer_limit integer)
returns table(allowed boolean, global_count bigint, consumer_count bigint)
language plpgsql security definer set search_path = public
as $$
declare v_global bigint; v_consumer bigint;
begin
  select count(*) into v_global from api_requests where created_at >= date_trunc('day', now());
  select daily_requests into v_consumer from api_consumers where id = p_consumer_id and status = 'active' for update;
  if v_consumer is null then return query select false, v_global, 0::bigint; return; end if;
  update api_consumers set daily_requests = 0, quota_day = current_date where id = p_consumer_id and quota_day <> current_date;
  select daily_requests into v_consumer from api_consumers where id = p_consumer_id;
  if v_global >= p_global_limit or v_consumer >= p_consumer_limit then return query select false, v_global, v_consumer; return; end if;
  update api_consumers set total_requests = total_requests + 1, daily_requests = daily_requests + 1, last_active_at = now() where id = p_consumer_id;
  return query select true, v_global + 1, v_consumer + 1;
end $$;

create or replace function public.food_nutrition_daily_usage()
returns table(day date, requests bigint, consumers bigint, unique_ips bigint, cache_hits bigint, products_discovered bigint, input_tokens bigint, output_tokens bigint, web_search_calls bigint, estimated_cost_usd numeric, failed_requests bigint, average_response_ms numeric)
language sql security definer set search_path = public
as $$
  select created_at::date, count(*), count(distinct consumer_id), count(distinct ip_hash), count(*) filter (where cache_hit), count(distinct product_id), sum(input_tokens), sum(output_tokens), sum(web_search_calls), sum(estimated_cost_usd), count(*) filter (where response_status >= 400), avg(processing_time_ms)
  from api_requests group by created_at::date order by created_at::date desc;
$$;

revoke all on function public.consume_food_nutrition_quota(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.food_nutrition_daily_usage() from public, anon, authenticated;
