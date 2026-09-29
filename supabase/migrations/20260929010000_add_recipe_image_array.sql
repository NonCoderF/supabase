alter table public.recipe_image_cache
add column if not exists images jsonb;
