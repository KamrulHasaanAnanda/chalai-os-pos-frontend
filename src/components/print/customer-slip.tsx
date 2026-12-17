import { useTranslations } from "next-intl";
import type { Kot, ReceiptWidth } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { nestToppings } from "@/lib/modifiers";
import { tokenKind } from "@/lib/token-label";
import { dishName } from "./kot-slip";
import { cn } from "@/lib/utils";

/**
 * The customer's token, printed with the kitchen ticket when an order is first sent, or on its own from the order
 * screen: the restaurant, the token number (the order's serial when it has none) in big type, called out when the food
 * is ready, then where it is for, the time and what was ordered. No prices: the bill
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
        narrow ? "px-[2mm] py-[3mm] text-[11px]" : "px-[4mm] py-[4mm] text-[12px]",
      )}
      style={{ width: `${width}mm` }}
    >
      <header className="text-center">
        <p className="font-semibold">{restaurantName}</p>
        <p className="mt-2 text-[10px] tracking-widest">{t("customerHeading")}</p>
        <p className={cn("font-bold leading-none", narrow ? "text-[40px]" : "text-[48px]")}>#{kot.tokenNo ?? kot.orderNumber}</p>
        <p className="mt-1 font-semibold">{place}</p>
        <p>{formatDateTime(kot.sentAt, timeZone)}</p>
      </header>
      <hr className="my-2 border-dashed border-black" />
      <ul className="space-y-0.5">
        {nestToppings(kot.items).map(({ item, toppings }, i) => (
          <li key={i}>
            <p className="flex gap-2">
              <span className="w-6 shrink-0">{item.quantity} ×</span>
              <span>{dishName(item.name)}</span>
            </p>
            {toppings.map((x, j) => (
              <p key={j} className="pl-8">
                + {dishName(x.name)}
              </p>
            ))}
          </li>
        ))}
      </ul>
      <hr className="my-2 border-dashed border-black" />
      <p className="text-center text-[11px]">{t("customerKeep")}</p>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px]">
        {t("poweredBy")}
        {/* eslint-disable-next-line @next/next/no-img-element -- a small local SVG that must be there when the slip prints */}
        <img src="/brand/logo-en-on-light.svg" alt="Chalai" className="h-[14px] w-auto grayscale" />
      </p>
    </article>
  );
}
