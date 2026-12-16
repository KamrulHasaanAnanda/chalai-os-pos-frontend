import { useTranslations } from "next-intl";
import type { Kot, ReceiptWidth } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { tokenKind } from "@/lib/token-label";
import { cn } from "@/lib/utils";

/**
 * The customer's copy, printed with the kitchen ticket when an order is first sent: the restaurant, the order number
 * in big type (called out when the food is ready), where it is for, the time and what was ordered. No prices: the bill
 * comes later. It starts a new page so the printer cuts it apart from the kitchen ticket.
 */
export function CustomerSlip({
  kot,
  restaurantName,
  width,
  timeZone,
}: {
  kot: Kot;
  restaurantName: string;
  width: ReceiptWidth;
  timeZone: string;
}) {
  const t = useTranslations("kot");
  const tOrder = useTranslations("order");
  const narrow = width === 58;
  const place = kot.tableLabel
    ? tOrder("table", { table: kot.tableLabel })
    : kot.tokenNo
      ? tOrder(kot.eatIn ? "eatingIn" : tokenKind(kot.type), { token: kot.tokenNo })
      : tOrder("takeaway");
  return (
    <article
      className={cn(
        "mx-auto max-w-full break-before-page bg-white font-mono leading-[1.35] text-black shadow print:shadow-none",
        narrow ? "px-[2mm] py-[3mm] text-[12px]" : "px-[4mm] py-[4mm] text-[14px]",
      )}
      style={{ width: `${width}mm` }}
    >
      <header className="text-center">
        <p className="font-semibold">{restaurantName}</p>
        <p className="mt-2 text-[11px] tracking-widest">{t("customerHeading")}</p>
        <p className={cn("font-bold leading-none", narrow ? "text-[44px]" : "text-[56px]")}>#{kot.orderNumber}</p>
        <p className="mt-1 font-semibold">{place}</p>
        <p>{formatDateTime(kot.sentAt, timeZone)}</p>
      </header>
      <hr className="my-2 border-dashed border-black" />
      <ul className="space-y-0.5">
        {kot.items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="shrink-0">{item.quantity} ×</span>
            <span>{item.name}</span>
          </li>
        ))}
      </ul>
      <hr className="my-2 border-dashed border-black" />
      <p className="text-center text-[11px]">{t("customerKeep")}</p>
    </article>
  );
}
