import type { PageResult, ResourceKind, ResourceQuery } from "@/lib/ui/pagination";

export async function fetchPage<T>(
  kind: ResourceKind,
  query: ResourceQuery,
  signal?: AbortSignal
): Promise<PageResult<T>> {
  const res = await fetch(`/api/resources/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
    signal,
  });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  return (await res.json()) as PageResult<T>;
}
