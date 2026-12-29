import { assertEquals, assertStringIncludes } from "@std/assert";
import { createHandler as deleteHandler } from "../delete-chat-account/index.ts";
import { createHandler as exportHandler } from "../export-chat-account/index.ts";
import { createHandler as workerHandler } from "../process-chat-account-deletions/index.ts";
import {
  CONFIRMATION,
  dependencies,
  FakeClient,
  NOW,
  token,
  USER_ID,
  WORKER_SECRET,
} from "./lifecycle-test-support.deno.ts";

Deno.test("export rejects stale authentication before creating clients", async () => {
  const admin = new FakeClient();
  let created = 0;
  const setup = dependencies(admin);
  const handler = exportHandler({
    ...setup.deps,
    createClient: (() => {
      created++;
      return admin;
    }) as never,
  });
  const response = await handler(
    new Request("https://local.invalid/export", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token(Math.floor(NOW / 1000) - 601)}`,
      },
    }),
  );
  assertEquals(response.status, 401);
  assertEquals(await response.json(), { error: "recent_sign_in_required" });
  assertEquals(created, 0);
});

Deno.test("export returns a private Chat-only JSON document and records the audit receipt", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_claim_data_export_slot = "audit-event-1";
  const handler = exportHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/export", {
      method: "POST",
      headers: { Authorization: `Bearer ${token()}` },
    }),
  );
  assertEquals(response.status, 200);
  assertStringIncludes(
    response.headers.get("content-disposition") ?? "",
    "vendrith-chat-export-",
  );
  const document = await response.json();
  assertEquals(document.manifest.product, "Vendrith Chat");
  assertEquals(document.data.profile.length, 0);
  assertStringIncludes(
    document.manifest.omitted.join(" "),
    "World of Vendrith",
  );
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_data_export_events" && write.action === "update"
    ),
    true,
  );
});

Deno.test("delete endpoint blocks World-linked identities and records a blocked job", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_deletion_world_reference_tables = ["world_profiles"];
  const handler = deleteHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/delete", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ confirmation: CONFIRMATION }),
    }),
  );
  assertEquals(response.status, 409);
  assertEquals(
    (await response.json()).error,
    "shared_auth_identity_has_world_data",
  );
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_account_deletion_jobs" &&
      (write.value as Record<string, unknown>)?.status === "blocked"
    ),
    true,
  );
});

Deno.test("delete endpoint queues, tombstones profile, revokes membership, and logs out", async () => {
  const admin = new FakeClient();
  const setup = dependencies(admin);
  const handler = deleteHandler(setup.deps);
  const response = await handler(
    new Request("https://local.invalid/delete", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ confirmation: CONFIRMATION }),
    }),
  );
  assertEquals(response.status, 202);
  assertEquals((await response.json()).status, "queued");
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_account_deletion_jobs" &&
      (write.value as Record<string, unknown>)?.status === "queued"
    ),
    true,
  );
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_profiles" && write.action === "upsert"
    ),
    true,
  );
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_members" && write.action === "delete"
    ),
    true,
  );
  assertEquals(setup.calls.length, 1);
});

Deno.test("worker requires its independent secret and completes cleanup with mocked services", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_claim_account_deletion_jobs = [{
    user_id: USER_ID,
    attempts: 0,
  }];
  const handler = workerHandler(dependencies(admin).deps);
  const denied = await handler(
    new Request("https://local.invalid/worker", {
      method: "POST",
      headers: { "x-worker-secret": "wrong" },
    }),
  );
  assertEquals(denied.status, 401);
  const response = await handler(
    new Request("https://local.invalid/worker", {
      method: "POST",
      headers: {
        "x-worker-secret": WORKER_SECRET,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ batch_size: 1 }),
    }),
  );
  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    claimed: 1,
    results: [{ status: "completed" }],
  });
  assertEquals(admin.deletedAuthUsers, [USER_ID]);
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_account_deletion_jobs" &&
      (write.value as Record<string, unknown>)?.status === "completed"
    ),
    true,
  );
});

Deno.test("worker schedules a retry and preserves Auth when attachment inventory fails", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_claim_account_deletion_jobs = [{
    user_id: USER_ID,
    attempts: 1,
  }];
  admin.queryErrors["chat_attachments:select"] = "simulated inventory outage";
  const handler = workerHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/worker", {
      method: "POST",
      headers: { "x-worker-secret": WORKER_SECRET },
    }),
  );
  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    claimed: 1,
    results: [{ status: "retry_scheduled" }],
  });
  const retry = admin.writes.find((write) =>
    write.table === "chat_account_deletion_jobs" && write.action === "update"
  );
  assertEquals((retry?.value as Record<string, unknown>)?.status, "failed");
  assertEquals(
    (retry?.value as Record<string, unknown>)?.last_error,
    "attachment_inventory_failed",
  );
  assertEquals(admin.deletedAuthUsers.length, 0);
});

Deno.test("delete endpoint blocks group owners before creating a queue request", async () => {
  const admin = new FakeClient();
  admin.queryRows.chat_members = [{
    conversation_id: "group-1",
    role: "owner",
  }];
  const handler = deleteHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/delete", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ confirmation: CONFIRMATION }),
    }),
  );
  assertEquals(response.status, 409);
  assertEquals(
    (await response.json()).error,
    "transfer_group_ownership_before_deletion",
  );
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_account_deletion_jobs" &&
      (write.value as Record<string, unknown>)?.status === "queued"
    ),
    false,
  );
});

Deno.test("worker blocks World-linked identity and never reaches Storage or Auth deletion", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_claim_account_deletion_jobs = [{
    user_id: USER_ID,
    attempts: 0,
  }];
  admin.rpcRows.chat_deletion_world_reference_tables = [
    "world_runtime_profiles",
  ];
  const handler = workerHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/worker", {
      method: "POST",
      headers: { "x-worker-secret": WORKER_SECRET },
    }),
  );
  assertEquals(response.status, 200);
  assertEquals(await response.json(), {
    claimed: 1,
    results: [{ status: "blocked" }],
  });
  assertEquals(admin.deletedAuthUsers.length, 0);
  assertEquals(admin.storageRemovals.length, 0);
  assertEquals(
    admin.writes.some((write) =>
      write.table === "chat_account_deletion_jobs" &&
      (write.value as Record<string, unknown>)?.status === "blocked"
    ),
    true,
  );
});

Deno.test("worker removes only user-owned avatar and attachment objects before Auth cleanup", async () => {
  const admin = new FakeClient();
  admin.rpcRows.chat_claim_account_deletion_jobs = [{
    user_id: USER_ID,
    attempts: 0,
  }];
  admin.singleRows.chat_profiles = {
    avatar_path: `profiles/${USER_ID}/avatar.png`,
  };
  admin.queryRows.chat_attachments = [{
    object_path: `${USER_ID}/private/file-a`,
  }, { object_path: `${USER_ID}/private/file-a` }];
  const handler = workerHandler(dependencies(admin).deps);
  const response = await handler(
    new Request("https://local.invalid/worker", {
      method: "POST",
      headers: { "x-worker-secret": WORKER_SECRET },
    }),
  );
  assertEquals(response.status, 200);
  assertEquals(admin.storageRemovals.length, 2);
  assertEquals(admin.storageRemovals[0].bucket, "vendrith-chat-avatars");
  assertEquals(admin.storageRemovals[1].bucket, "vendrith-chat-attachments");
  assertEquals(admin.storageRemovals[1].paths, [`${USER_ID}/private/file-a`]);
  assertEquals(admin.deletedAuthUsers, [USER_ID]);
});
