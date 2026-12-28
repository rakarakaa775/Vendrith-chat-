import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const migration = await readFile(
  new URL("supabase/migrations/20261106073236_anonymize_deleted_moderation_authors.sql", root),
  "utf8",
);
const worker = await readFile(
  new URL("supabase/functions/process-chat-account-deletions/index.ts", root),
  "utf8",
);
const community = await readFile(
  new URL("app/community/community-client.tsx", root),
  "utf8",
);

test("moderation author columns permit null tombstones and grant only column-scoped worker updates", () => {
  assert.match(migration, /chat_group_reports[\s\S]*?alter column reporter_id drop not null/i);
  assert.match(migration, /chat_group_moderation_events[\s\S]*?alter column actor_id drop not null/i);
  assert.match(migration, /grant update \(reporter_id\)[\s\S]*?chat_group_reports to service_role/i);
  assert.match(migration, /grant update \(actor_id\)[\s\S]*?chat_group_moderation_events to service_role/i);
  assert.doesNotMatch(migration, /grant update on table public\.chat_group_reports/i);
  assert.doesNotMatch(migration, /grant update on table public\.chat_group_moderation_events/i);
});

test("deletion worker anonymizes report and moderation authors before deleting Auth identity", () => {
  const reporterUpdate = worker.indexOf('admin.from("chat_group_reports").update({ reporter_id: null })');
  const actorUpdate = worker.indexOf('admin.from("chat_group_moderation_events").update({ actor_id: null })');
  const authDelete = worker.indexOf("admin.auth.admin.deleteUser(userId)");
  assert.notEqual(reporterUpdate, -1);
  assert.notEqual(actorUpdate, -1);
  assert.ok(reporterUpdate < authDelete);
  assert.ok(actorUpdate < authDelete);
  assert.match(worker, /if \(cleanup\.some\(\(result\) => result\.error\)\)\s*\{\s*throw new Error\("account_data_cleanup_failed"\)/);
});

test("moderation history renders a safe label for anonymized actors", () => {
  assert.match(community, /type ModerationEvent = \{[^\n]*actor_id: string \| null/);
  assert.match(community, /event\.actor_id\?\.slice\(0, 8\) \?\? "Deleted moderator"/);
});
