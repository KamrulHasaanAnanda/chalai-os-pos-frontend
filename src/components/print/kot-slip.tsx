import { useTranslations } from "next-intl";
import type { Kot, ReceiptWidth } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { nestToppings } from "@/lib/modifiers";
import { tokenKind } from "@/lib/token-label";
import { cn } from "@/lib/utils";

/** Menu names are often typed in capitals, and a kitchen reads mixed case faster. Words already mixed stay as typed. */
export const dishName = (name: string) =>
  name.replace(/[A-Z]{2,}/g, (word) => (word === "BBQ" || word === "KFC" ? word : word[0] + word.slice(1).toLowerCase()));

/**
 * One kitchen order ticket: table or token, round, time, who sent it, each dish with quantity and its note (variant
 * and add-ons are already in the kitchen line). No prices. Toppings sit under their dish, not as dishes of their own.
 */
export function KotSlip({
  kot,
  width,
  timeZone,
  reprint,
  fallback,
}: {
  kot: Kot;
  width: ReceiptWidth;
  timeZone: string;
  reprint: boolean;
  /** Printed by the POS because the kitchen screen was silent. */
  fallback: boolean;
}) {
  const t = useTranslations("kot");
  const tOrder = useTranslations("order");
  const narrow = width === 58;
  return (
    <article
      className={cn(
        "mx-auto max-w-full bg-white font-mono leading-[1.35] text-black shadow print:shadow-none",
        narrow ? "px-[2mm] py-[3mm] text-[11px]" : "px-[4mm] py-[4mm] text-[12px]",
      )}
      style={{ width: `${width}mm` }}
    >
      <header className="text-center">
        <p className="text-[10px] tracking-widest">{t("heading")}</p>
        <p className={cn("font-semibold", narrow ? "text-[18px]" : "text-[20px]")}>
          {kot.tableLabel ? tOrder("table", { table: kot.tableLabel }) : kot.tokenNo ? tOrder(kot.eatIn ? "eatingIn" : tokenKind(kot.type), { token: kot.tokenNo }) : tOrder("takeaway")}
        </p>
        {kot.areaName && <p>{kot.areaName}</p>}
        <p className="font-medium">
          {t("order", { number: kot.orderNumber })} · {t("round", { n: kot.roundNumber })}
        </p>
        <p>{formatDateTime(kot.sentAt, timeZone)}</p>
        <p>{kot.source === "pos" ? t("sentBy", { name: kot.sentBy ?? "" }) : [t(kot.source === "web" || kot.type === "pickup" || kot.type === "delivery" ? "fromWeb" : "fromQr"), kot.sentBy].filter(Boolean).join(" · ")}</p>
        {reprint && <p className="mt-1 font-bold">{t("reprint")}</p>}
      </header>
      <hr className="my-2 border-dashed border-black" />
      <ul className="space-y-1.5">
        {nestToppings(kot.items).map(({ item, toppings }, i) => (
          <li key={i}>
            <p className={cn("flex gap-2 font-semibold", narrow ? "text-[13px]" : "text-[14px]")}>
              <span className="w-6 shrink-0">{item.quantity} ×</span>
              <span>{dishName(item.name)}</span>
            </p>
            {toppings.map((x, j) => (
              <p key={j} className="pl-8">
                + {x.quantity !== item.quantity && `${x.quantity} × `}
                {dishName(x.name)}
              </p>
            ))}
            {item.note && <p className="pl-8 whitespace-pre-line">{item.note}</p>}
          </li>
        ))}
      </ul>
      {kot.note && (
        <>
          <hr className="my-2 border-dashed border-black" />
          <p className="font-semibold">{t("note", { note: kot.note })}</p>
        </>
      )}
      {fallback && <p className="mt-2 text-center text-[10px]">{t("fallback")}</p>}
    </article>
  );
}
