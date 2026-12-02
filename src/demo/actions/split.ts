// Frontend-only demo: browser stub for src/actions/split.ts (next.config.ts aliases it). The demo has no split API.
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function shareForItems(_orderId: string, _lines: { lineId: string; quantity: number }[]): Promise<Result<number>> {
  return { ok: false, error: "demo" };
}
