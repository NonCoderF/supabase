import { assert, assertFalse } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { filenameFromGetPath, isSafeFilename } from "./index.ts";

Deno.test("accepts an exact filename", () => {
  assert(isSafeFilename("squat_1197.mp4"));
});

Deno.test("rejects empty and traversal filenames", () => {
  for (const filename of ["", "   ", "../squat.mp4", "folder\\squat.mp4", "..\\squat.mp4", "/squat.mp4", "folder/../squat.mp4"]) {
    assertFalse(isSafeFilename(filename));
  }
  assert(isSafeFilename("clip/squat_0787.mp4"));
});

Deno.test("extracts the exact filename from the GET path", () => {
  assert(isSafeFilename(filenameFromGetPath("https://example.com/functions/v1/exercise-video/clip/squat_0787.mp4")));
  assert(isSafeFilename(filenameFromGetPath("https://example.com/exercise-video/clip/squat_0787.mp4")));
  assertFalse(isSafeFilename(filenameFromGetPath("https://example.com/functions/v1/exercise-video/%2E%2E/squat.mp4")));
});
