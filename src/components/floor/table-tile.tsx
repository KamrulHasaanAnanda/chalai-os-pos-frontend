"use client";

import { openOrder } from "@/actions/orders";
import type { FloorTable } from "@/lib/api/types";
import { formatTaka } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";

/** One table on the floor map. A free table starts an order; a busy one opens it. */
export function TableTile({ table }: { table: FloorTable }) {
  const t = useTranslations("floor");
  const tStatus = useTranslations("tableStatus");
  const status = table.status;
  const guests = table.order?.guestCount ?? table.seats;
  const label = t("tableAria", { table: table.label, status: tStatus(status) });
  const className = cn(
    "relative flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-center transition-colors",
    "focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none",
    status === "free" && "border border-dashed border-zinc-300 bg-zinc-50 hover:border-[#e2531f] hover:bg-[#fff7f3]",
    status === "occupied" && "border border-solid border-[#e2531f] bg-[#fff1ea]",
    status === "food_ready" && "border border-solid border-emerald-500 bg-emerald-50",
    status === "bill_requested" && "border border-solid border-blue-500 bg-blue-50",
    status === "needs_approval" && "border border-solid border-red-300 bg-white",
  );
  const body = (
    <>
      {status === "needs_approval" && (
        <span aria-hidden className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-red-600" />
      )}
      <span className="max-w-full truncate px-1 text-[18px] leading-none font-extrabold tracking-tight text-zinc-950 tabular-nums">
        {table.label}
      </span>
      <span className="text-[9px] font-bold tracking-wide text-zinc-500 uppercase">{tStatus(status)}</span>
      {status === "occupied" && table.order && (
        <span className="max-w-full truncate text-[10px] font-semibold text-zinc-700 tabular-nums">
          {t("guests", { n: guests })} · {formatTaka(table.order.totalTaka)}
        </span>
      )}
    </>
  );
  if (table.order) {
    return (
      <Link href={orderHref(table.order.id)} aria-label={label} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <form action={openOrder}>
      <input type="hidden" name="tableId" value={table.id} />
      <input type="hidden" name="back" value="/floor" />
      <button type="submit" aria-label={label} className={className}>
        {body}
      </button>
    </form>
  );
}
