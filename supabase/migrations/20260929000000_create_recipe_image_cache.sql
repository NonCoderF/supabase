create table if not exists public.recipe_image_cache (
  recipe_key text primary key,
  recipe_name text not null,
  cuisine text not null,
  image_url text,
  source_url text,
  created_at timestamptz not null default now()
);

alter table public.recipe_image_cache enable row level security;
