import { useEffect, useState } from "react";
import type { Page } from "@/domain/domain";
export async function request<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
  key?: string,
): Promise<T> {
  const headers = new Headers();
  if (token) headers.set("Authorization", "Bearer " + token);
  if (body) headers.set("Content-Type", "application/json");
  if (key) headers.set("Idempotency-Key", key);
  const response = await fetch("/api/v1/" + path, {
    method,
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const fields = Object.entries(problem?.fieldErrors || {}).map(
      ([field, error]) => field + " " + error,
    );
    throw new Error(
      response.status === 401
        ? "Session expired. Please sign in again."
        : fields.join(", ") ||
          problem?.message ||
          "Cannot reach the ticket service. Please retry.",
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
async function list<T>(path: string, token?: string) {
  const items: T[] = [];
  for (let page = 0; ; page++) {
    const data = await request<Page<T>>(
      path + "?sort=id,asc&size=100&page=" + page,
      token,
    );
    items.push(...data.content);
    if (page + 1 >= data.totalPages) return items;
  }
}
export function useData<T>(path: string, token?: string, many = false) {
  const [version, refresh] = useState(0);
  const [state, set] = useState<{ data?: T; error?: string }>({});
  useEffect(() => {
    let active = true;
    set({});
    const result = many ? list(path, token) : request<T>(path, token);
    result
      .then((data) => {
        if (active) set({ data: data as T });
      })
      .catch((err) => {
        if (active) set({ error: err.message });
      });
    return () => {
      active = false;
    };
  }, [path, token, version, many]);
  return { ...state, reload: () => refresh((v) => v + 1) };
}
