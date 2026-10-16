create table if not exists public.unidentified_scans (
  id uuid primary key default gen_random_uuid(),
  image_hash text not null unique,
  nutrition jsonb not null default '{}'::jsonb,
  nutrition_basis text not null default 'unknown' check (nutrition_basis in ('per_100g','per_100ml','per_serving','unknown')),
  serving_size jsonb,
  extraction_confidence numeric check (extraction_confidence is null or (extraction_confidence >= 0 and extraction_confidence <= 1)),
  source_type text not null default 'packaging_label',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.api_requests add column if not exists unknown_scan_id uuid references public.unidentified_scans(id) on delete set null;
alter table public.api_requests add column if not exists image_type text check (image_type is null or image_type in ('product_front','nutrition_label','product_with_nutrition','unsupported'));
alter table public.api_requests add column if not exists extraction_success boolean not null default false;
create index if not exists api_requests_image_type_idx on public.api_requests(image_type);
create index if not exists unidentified_scans_created_idx on public.unidentified_scans(created_at);

alter table public.unidentified_scans enable row level security;
drop policy if exists unidentified_scans_no_anon_read on public.unidentified_scans;
create policy unidentified_scans_no_anon_read on public.unidentified_scans for all to anon using (false) with check (false);
