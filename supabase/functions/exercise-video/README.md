# exercise-video

Returns the direct browser-playable URL for one exact object in the `exercises` bucket. Folder paths such as `clip/squat_0787.mp4` are supported.
GET `/functions/v1/exercise-video/<filename>` redirects the browser directly to the video. POST keeps the JSON response with the signed/public URL.

## Configuration

Set these Edge Function secrets/configuration values:

```text
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
EXERCISE_VIDEO_BUCKET_PUBLIC=true
EXERCISE_VIDEO_SIGNED_URL_EXPIRES_IN=3600
```

`SUPABASE_SERVICE_ROLE_KEY` is used only inside the function and is never returned to clients. The current configuration uses the public `exercises` bucket. Set `EXERCISE_VIDEO_BUCKET_PUBLIC=false` if the bucket becomes private; otherwise the function returns a signed URL.

## Deploy

From the repository root:

```powershell
supabase secrets set SUPABASE_URL=https://your-project.supabase.co SUPABASE_SERVICE_ROLE_KEY=... EXERCISE_VIDEO_BUCKET_PUBLIC=true EXERCISE_VIDEO_SIGNED_URL_EXPIRES_IN=3600 --project-ref your-project-ref
supabase functions deploy exercise-video --no-verify-jwt --project-ref your-project-ref
```

Do not commit the service-role key or put it in frontend code.

## Test

Run the unit checks:

```powershell
deno test --allow-env supabase/functions/exercise-video/index_test.ts
```

Call the deployed function:

```powershell
curl.exe -X POST "https://your-project.supabase.co/functions/v1/exercise-video" -H "Content-Type: application/json" --data-raw '{"filename":"squat_1197.mp4"}'
```

Or use the exact filename path with GET:

```text
https://your-project.supabase.co/functions/v1/exercise-video/squat_1197.mp4
```
