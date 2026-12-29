export const NOW = 1_800_000_000_000;
export const USER_ID = "11111111-2222-4333-8444-555555555555";
export const WORKER_SECRET = "local-test-worker-secret-with-at-least-32-chars";
export const CONFIRMATION = "DELETE MY VENDRITH ACCOUNT";
export function token(authTime = Math.floor(NOW / 1000)) {
  const payload = btoa(JSON.stringify({ sub: USER_ID, auth_time: authTime }))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `header.${payload}.signature`;
}
export class FakeQuery {
  private action = "select";
  constructor(
    private readonly client: FakeClient,
    private readonly table: string,
  ) {}
  select(_columns?: string) {
    return this;
  }
  eq(_column: string, _value: unknown) {
    return this;
  }
  order(_column: string, _options?: unknown) {
    return this;
  }
  range(_from: number, _to: number) {
    return this;
  }
  in(_column: string, _values: unknown[]) {
    return this;
  }
  or(_expression: string) {
    return this;
  }
  upsert(value: unknown, _options?: unknown) {
    this.action = "upsert";
    this.client.writes.push({ table: this.table, action: this.action, value });
    return this;
  }
  update(value: unknown) {
    this.action = "update";
    this.client.writes.push({ table: this.table, action: this.action, value });
    return this;
  }
  delete() {
    this.action = "delete";
    this.client.writes.push({ table: this.table, action: this.action });
    return this;
  }
  private result() {
    const error = this.client.queryErrors[`${this.table}:${this.action}`];
    if (error) return { data: null, error: { message: error } };
    return this.action === "select"
      ? { data: this.client.queryRows[this.table] ?? [], error: null }
      : { data: null, error: null };
  }
  maybeSingle() {
    const error = this.client.queryErrors[`${this.table}:maybeSingle`];
    return Promise.resolve(
      error
        ? { data: null, error: { message: error } }
        : { data: this.client.singleRows[this.table] ?? null, error: null },
    );
  }
  then(
    resolve: (value: unknown) => unknown,
    reject?: (reason: unknown) => unknown,
  ) {
    return Promise.resolve(this.result()).then(resolve, reject);
  }
}
export class FakeClient {
  queryRows: Record<string, unknown[]> = {};
  singleRows: Record<string, unknown> = {};
  queryErrors: Record<string, string> = {};
  rpcRows: Record<string, unknown> = {};
  rpcErrors: Record<string, string> = {};
  writes: Array<Record<string, unknown>> = [];
  storageRemovals: Array<{ bucket: string; paths: string[] }> = [];
  deletedAuthUsers: string[] = [];
  auth = {
    getUser: (_token: string) =>
      Promise.resolve({
        data: {
          user: {
            id: USER_ID,
            email: "local-test@example.invalid",
            is_anonymous: false,
          },
        },
        error: null,
      }),
    admin: {
      deleteUser: (id: string) => {
        this.deletedAuthUsers.push(id);
        return Promise.resolve({ data: {}, error: null });
      },
    },
  };
  storage = {
    from: (bucket: string) => ({
      remove: (paths: string[]) => {
        this.storageRemovals.push({ bucket, paths });
        return Promise.resolve({ data: [], error: null });
      },
    }),
  };
  from(table: string) {
    return new FakeQuery(this, table);
  }
  rpc(name: string, _args: unknown) {
    const error = this.rpcErrors[name];
    return Promise.resolve(
      error
        ? { data: null, error: { message: error } }
        : { data: this.rpcRows[name] ?? null, error: null },
    );
  }
}
export function dependencies(admin: FakeClient, user = new FakeClient()) {
  const env: Record<string, string> = {
    SUPABASE_URL: "https://local.invalid",
    SUPABASE_ANON_KEY: "local-anon-key",
    SUPABASE_SERVICE_ROLE_KEY: "local-service-role-key",
    CHAT_DELETION_WORKER_SECRET: WORKER_SECRET,
  };
  const calls: string[] = [];
  return {
    calls,
    deps: {
      env: { get: (key: string) => env[key] },
      createClient:
        ((_url: string, key: string) =>
          key === env.SUPABASE_ANON_KEY ? user : admin) as never,
      now: () => NOW,
      fetch: ((input: RequestInfo | URL) => {
        calls.push(String(input));
        return Promise.resolve(new Response(null, { status: 204 }));
      }) as typeof fetch,
    },
  };
}
