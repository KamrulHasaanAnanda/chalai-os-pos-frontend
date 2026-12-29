import type { PrintPending } from "@/lib/api/types";

/** Matches the API: a kitchen screen silent this long is treated as offline. */
export const KITCHEN_SILENT_MS = 30_000;

/** True only when fallback is on and no kitchen screen has been heard from recently. */
export function kitchenScreenSilent(
  pending: Pick<PrintPending, "kitchenSeenAt" | "settings">,
  now = Date.now(),
): boolean {
  if (!pending.settings.printerFallback) return false;
  if (!pending.kitchenSeenAt) return true;
  const seen = Date.parse(pending.kitchenSeenAt);
  if (Number.isNaN(seen)) return true;
  return now - seen > KITCHEN_SILENT_MS;
}

/** Rounds the POS may offer to print because the kitchen screen is silent. */
export function fallbackPrintRounds(pending: PrintPending, now = Date.now()) {
  if (!kitchenScreenSilent(pending, now)) return [];
  return pending.rounds;
}
