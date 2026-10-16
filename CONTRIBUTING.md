# Contributing

Use a feature branch, keep changes focused, and do not commit secrets, product photos, or service-role keys. Add migrations for schema changes and tests for validation, cache, lookup, and error behavior. Run `deno test --allow-net supabase/functions/food-nutrition/*.test.ts` before opening a pull request. External OpenAI, Open Food Facts, and Supabase calls must be mocked in tests.
