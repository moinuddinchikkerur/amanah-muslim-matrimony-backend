import type { ApiEnvelope } from "./types";

export async function api<T>(
  path: string,
  options: RequestInit & { adminKey?: string } = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (options.adminKey) {
    headers.set("x-admin-api-key", options.adminKey);
  }

  const response = await fetch(`/api${path}`, { ...options, headers });
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !payload || "error" in payload) {
    const message = payload && "error" in payload
      ? payload.error.message
      : `Request failed with ${response.status}`;
    throw new Error(message);
  }

  return payload.data;
}
