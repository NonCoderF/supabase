# OpenFoodAI API

OpenFoodAI is a free, open-source packaged-food nutrition API built on Supabase Edge Functions, PostgreSQL, Open Food Facts, and OpenAI. It accepts JPEG, PNG, and WebP images up to 5 MB and returns product identity plus nutrition normalized to the source basis. Product identification is optional when a readable nutrition label is present. Missing values remain `null`; uncertain data is never presented as verified.

## Quick start

1. Create a Supabase project and an OpenAI API account. ChatGPT subscriptions do not include API billing; the OpenAI API is billed separately and requires an API key with billing enabled.
2. Copy `.env.example` to your deployment secret manager. Never commit the values.
3. Apply migrations and set secrets:

```sh
supabase db push
supabase secrets set OPENAI_API_KEY=... SUPABASE_SERVICE_ROLE_KEY=... IP_HASH_SECRET=...
supabase functions deploy food-nutrition --no-verify-jwt
```

```sh
curl -X POST https://PROJECT.supabase.co/functions/v1/food-nutrition \
  -F image=@food.jpg
```

JSON clients may send `{ "imageBase64": "data:image/jpeg;base64,..." }` or `{ "imageUrl": "https://..." }`.

When only the back nutrition table is readable, product identification is optional:

```json
{
  "success": true,
  "product": {
    "name": "Unknown",
    "brand": null,
    "identification_status": "unknown",
    "nutrition": { "energy_kcal": 540, "protein_g": 6.5, "sodium_mg": null },
    "nutrition_basis": "per_100g",
    "source": "packaging_label"
  },
  "metadata": { "image_type": "nutrition_label", "cached": false, "web_search_used": false }
}
```

Readable packaging labels are stored in `unidentified_scans` when no product identity is available. They are not inserted into `food_products` as an `Unknown` product. Per-serving values remain per-serving; the API does not silently convert them to per-100g.

## Response

```json
{
  "success": true,
  "cached": false,
  "product": {
    "brand": "Example",
    "product_name": "Granola",
    "variant": "Almond",
    "nutrition_json": { "calories": 450, "protein_g": 10, "carbohydrates_g": 64, "sugar_g": null, "fat_g": 16, "fiber_g": 8, "sodium_mg": 120 },
    "nutrition_basis": "per_100g",
    "verification_status": "verified",
    "source_urls": ["https://world.openfoodfacts.org/"]
  }
}
```

Readable nutrition labels are returned directly and do not trigger Open Food Facts or web research. Manufacturer-label extraction is distinguished from AI-assisted web research in `metadata.web_search_used`. Caller authorization is not required, matching `analyze-image`. Admin analytics remain available only to service-role callers through `food_nutrition_daily_usage()`.

## Development and deployment

```sh
supabase start
supabase db reset
supabase functions serve food-nutrition --no-verify-jwt
deno test --allow-net supabase/functions/food-nutrition/*.test.ts
supabase db push
supabase functions deploy food-nutrition --no-verify-jwt
```

The existing `analyze-image` function is intentionally unchanged. OpenAI and real Supabase deployments require credentials and are not exercised by the unit tests.
