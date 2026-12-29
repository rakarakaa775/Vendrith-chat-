/** Pure lifecycle guards shared by account export, deletion, and worker code. */
export function authTimeFromJwt(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(
      atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")),
    );
    return typeof decoded.auth_time === "number" &&
        Number.isFinite(decoded.auth_time)
      ? decoded.auth_time
      : null;
  } catch {
    return null;
  }
}

export function hasRecentAuthentication(
  authTime: number | null,
  now: number,
  maxAgeSeconds: number,
): boolean {
  return authTime !== null && authTime > 0 && authTime <= now + 60 &&
    now - authTime <= maxAgeSeconds;
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export function normalizeBatchSize(value: unknown, fallback = 10): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(25, Math.floor(value)));
}

export function deletionRetrySeconds(attempts: number): number {
  const safeAttempts = Number.isFinite(attempts)
    ? Math.max(0, Math.floor(attempts))
    : 0;
  return Math.min(3600, 30 * (2 ** Math.min(safeAttempts, 7)));
}

export function uniqueStoragePaths(paths: string[]): string[] {
  return [
    ...new Set(
      paths.filter((path) => typeof path === "string" && path.length > 0),
    ),
  ];
}

export function deletionBlockReason(
  worldReferenceCount: number,
  ownedGroupCount: number,
):
  | "shared_auth_identity_has_world_data"
  | "group_ownership_transfer_required"
  | null {
  if (worldReferenceCount > 0) return "shared_auth_identity_has_world_data";
  if (ownedGroupCount > 0) return "group_ownership_transfer_required";
  return null;
}

export function isDeletionCompleted(
  status: string | null | undefined,
): boolean {
  return status === "completed";
}

export function exceedsExportRowLimit(
  rowCount: number,
  maxRows: number,
): boolean {
  return rowCount > maxRows;
}
