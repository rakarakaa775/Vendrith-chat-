import {
  authTimeFromJwt,
  deletionBlockReason,
  deletionRetrySeconds,
  exceedsExportRowLimit,
  hasRecentAuthentication,
  isDeletionCompleted,
  normalizeBatchSize,
  safeEqual,
  uniqueStoragePaths,
} from "./account-lifecycle.ts";
import { assertEquals } from "@std/assert";

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/=/g, "").replace(
    /\+/g,
    "-",
  ).replace(/\//g, "_");
  return `header.${encoded}.signature`;
}

Deno.test("auth time parser accepts numeric auth_time and rejects malformed or missing claims", () => {
  assertEquals(
    authTimeFromJwt(jwt({ auth_time: 1_800_000_000 })),
    1_800_000_000,
  );
  assertEquals(authTimeFromJwt(jwt({ auth_time: "1800000000" })), null);
  assertEquals(authTimeFromJwt(jwt({ sub: "user" })), null);
  assertEquals(authTimeFromJwt("not-a-jwt"), null);
});

Deno.test("recent sign-in guard accepts fresh sessions and rejects stale, future, zero, and absent times", () => {
  const now = 1_800_000_000;
  assertEquals(hasRecentAuthentication(now - 600, now, 600), true);
  assertEquals(hasRecentAuthentication(now - 601, now, 600), false);
  assertEquals(hasRecentAuthentication(now + 61, now, 600), false);
  assertEquals(hasRecentAuthentication(now + 60, now, 600), true);
  assertEquals(hasRecentAuthentication(0, now, 600), false);
  assertEquals(hasRecentAuthentication(null, now, 600), false);
});

Deno.test("worker secret comparison handles equal, unequal, and different-length values", () => {
  assertEquals(safeEqual("secret-value", "secret-value"), true);
  assertEquals(safeEqual("secret-value", "secret-valUe"), false);
  assertEquals(safeEqual("short", "longer"), false);
  assertEquals(safeEqual("", ""), true);
});

Deno.test("worker batch size is finite, integral, and bounded to 1..25", () => {
  assertEquals(normalizeBatchSize(4.9), 4);
  assertEquals(normalizeBatchSize(0), 1);
  assertEquals(normalizeBatchSize(100), 25);
  assertEquals(normalizeBatchSize(Number.NaN), 10);
  assertEquals(normalizeBatchSize("5"), 10);
});

Deno.test("deletion retry delay grows exponentially and caps at one hour", () => {
  assertEquals(deletionRetrySeconds(0), 30);
  assertEquals(deletionRetrySeconds(1), 60);
  assertEquals(deletionRetrySeconds(4), 480);
  assertEquals(deletionRetrySeconds(7), 3_600);
  assertEquals(deletionRetrySeconds(99), 3_600);
  assertEquals(deletionRetrySeconds(-3), 30);
});

Deno.test("storage cleanup paths discard empty entries and duplicates without reordering", () => {
  assertEquals(uniqueStoragePaths(["a/file", "", "b/file", "a/file"]), [
    "a/file",
    "b/file",
  ]);
});

Deno.test("deletion is blocked for World references before group ownership checks", () => {
  assertEquals(
    deletionBlockReason(1, 0),
    "shared_auth_identity_has_world_data",
  );
  assertEquals(deletionBlockReason(0, 2), "group_ownership_transfer_required");
  assertEquals(
    deletionBlockReason(1, 2),
    "shared_auth_identity_has_world_data",
  );
  assertEquals(deletionBlockReason(0, 0), null);
});

Deno.test("completed deletion jobs are recognized idempotently", () => {
  assertEquals(isDeletionCompleted("completed"), true);
  assertEquals(isDeletionCompleted("queued"), false);
  assertEquals(isDeletionCompleted(null), false);
  assertEquals(isDeletionCompleted(undefined), false);
});

Deno.test("export collection limit permits the boundary and rejects overflow", () => {
  assertEquals(exceedsExportRowLimit(20_000, 20_000), false);
  assertEquals(exceedsExportRowLimit(20_001, 20_000), true);
});
