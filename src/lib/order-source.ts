import type { Order, Round } from "@/lib/api/types";

type SourceOrder = Pick<Order, "type" | "tableLabel">;
type SourceRound = Pick<Round, "source">;

/** Website pickup/delivery: the API marks the round `web`, and table-less pickup/delivery orders are online too. */
export function isWebsiteOrder(order: SourceOrder, round?: SourceRound | null): boolean {
  if (round?.source === "web") return true;
  if (order.tableLabel) return false;
  return order.type === "pickup" || order.type === "delivery";
}

/** Translation key under `order` / `kot` for where a round came from. */
export function roundSourceKey(
  order: SourceOrder,
  round: SourceRound,
): "fromWeb" | "fromQr" | "fromPos" {
  if (isWebsiteOrder(order, round)) return "fromWeb";
  if (round.source === "qr") return "fromQr";
  return "fromPos";
}

/** Incoming / bill totals: website orders were quoted the payable bill (coupon, VAT, charges). */
export function incomingRoundTotalTaka(
  order: Pick<Order, "type" | "tableLabel" | "totalTaka">,
  round: Pick<Round, "source"> & { items: { cancelledAt: string | null; lineTotalTaka: number }[] },
): number {
  if (isWebsiteOrder(order, round)) return order.totalTaka;
  return round.items.filter((item) => !item.cancelledAt).reduce((sum, item) => sum + item.lineTotalTaka, 0);
}
