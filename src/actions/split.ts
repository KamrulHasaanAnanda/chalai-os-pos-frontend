"use server";
// Bill split by dish: the share one guest owes for the units they took (POST /pos/orders/:id/split).
import { billRoles, act, requireStaff } from "@/lib/session";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function shareForItems(orderId: string, lines: { lineId: string; quantity: number }[]): Promise<Result<number>> {
  await requireStaff({ roles: billRoles });
  const picked = lines.filter((l) => Number.isInteger(l.quantity) && l.quantity > 0).slice(0, 100);
  if (picked.length === 0) return { ok: false, error: "nothing_to_split" };
  const r = await act((api) => api.splitByItems(orderId, picked));
  if (!r.ok) return { ok: false, error: r.error.code };
  return { ok: true, data: r.data.parts[0]?.payableTaka ?? 0 };
}
