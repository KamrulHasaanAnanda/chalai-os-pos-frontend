"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import type { Floor, FloorParcel, FloorReservation, FloorTable, TableStatus } from "@/lib/api/types";
import { formatTaka, formatTime } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { STATUS_SORT } from "@/lib/table-card-config";
import { cn } from "@/lib/utils";

/** The most cards one column draws before it says "+N more". */
const MAX_CARDS = 6;

const CARD =
  "block rounded-xl border border-[#ececf0] bg-white px-3 py-2.5 text-left transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-[0_8px_18px_-12px_rgba(16,16,20,.3)] focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const STRIPE: Partial<Record<TableStatus, string>> = {
  needs_approval: "bg-orange-500",
  food_ready: "bg-emerald-500",
  bill_requested: "bg-blue-500",
};
const TAG: Partial<Record<TableStatus, string>> = {
  needs_approval: "bg-orange-50 text-orange-700",
  food_ready: "bg-emerald-50 text-emerald-700",
  bill_requested: "bg-blue-50 text-blue-700",
};

/** Four columns: who is arriving, who is seated, what needs someone now, and open takeaway orders. */
export function LiveBoard({ floor }: { floor: Floor }) {
  const t = useTranslations("floor.board");
  const tStatus = useTranslations("tableStatus");
  const tCard = useTranslations("floor.tableCard");

  const tables = floor.areas.flatMap((a) => a.tables);
  const seated = tables.filter((x) => x.status === "occupied" && x.order);
  // Most urgent first (approve, then food ready, then bill), and the longest wait first within each.
  const needs = tables
    .filter((x) => x.status === "needs_approval" || x.status === "food_ready" || x.status === "bill_requested")
    .sort((a, b) => STATUS_SORT[a.status] - STATUS_SORT[b.status] || (a.order?.openedAt ?? "").localeCompare(b.order?.openedAt ?? ""));
  const arriving = floor.reservations ?? [];
  const parcels = floor.parcels ?? [];

  return (
    <section aria-labelledby="live-board" className="rounded-[18px] border border-[#ececf0] bg-white p-4">
      <header className="mb-3 flex items-center gap-2">
        <h2 id="live-board" className="flex-1 text-[16px] font-bold tracking-tight text-zinc-950">
          {t("title")}
        </h2>
        <Link
          href="/tables"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[13.5px] font-semibold text-[#e2531f] focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none"
        >
          {t("allTables")}
          <Icon name="arrow" className="size-4" />
        </Link>
      </header>

      <div className="grid grid-cols-[repeat(4,minmax(170px,1fr))] gap-2.5 overflow-x-auto pb-1">
        <Column dot="bg-violet-500" title={t("arriving")} count={arriving.length} empty={t("emptyArriving")} more={arriving.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/reservations">
          {arriving.slice(0, MAX_CARDS).map((row) => (
            <ArrivingCard key={row.id} row={row} noTable={t("noTable")} guests={t("guests", { n: row.partySize })} />
          ))}
        </Column>

        <Column dot="bg-orange-500" title={t("seated")} count={seated.length} empty={t("emptySeated")} more={seated.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/tables">
          {seated.slice(0, MAX_CARDS).map((table) => (
            <SeatedCard key={table.id} table={table} eyebrow={tCard("eyebrow")} guests={t("guests", { n: table.order?.guestCount ?? table.seats })} />
          ))}
        </Column>

        <Column dot="bg-amber-500" title={t("needs")} count={needs.length} empty={t("allGood")} calm more={needs.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/tables">
          {needs.slice(0, MAX_CARDS).map((table) => (
            <NeedsCard key={table.id} table={table} eyebrow={tCard("eyebrow")} tag={tStatus(table.status)} />
          ))}
        </Column>

        <Column dot="bg-sky-500" title={t("takeaway")} count={parcels.length} empty={t("emptyTakeaway")} more={parcels.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/orders">
          {parcels.slice(0, MAX_CARDS).map((parcel) => (
            <ParcelCard
              key={parcel.id}
              parcel={parcel}
              status={
                parcel.billRequested
                  ? tStatus("bill_requested")
                  : parcel.readyRounds > 0
                    ? t("readyPickup")
                    : parcel.totalTaka > 0
                      ? t("inKitchen")
                      : t("nothingYet")
              }
            />
          ))}
        </Column>
      </div>
    </section>
  );
}

function Column({
  dot,
  title,
  count,
  empty,
  calm,
  more,
  moreLabel,
  moreHref,
  children,
}: {
  dot: string;
  title: string;
  count: number;
  empty: string;
  /** The empty state is good news, not an absence. */
  calm?: boolean;
  more: number;
  moreLabel: (n: number) => string;
  moreHref: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[260px] min-w-0 flex-col rounded-[14px] bg-[#f7f7f8] p-2.5">
      <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-zinc-900">
        <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot)} />
        <span className="min-w-0 flex-1">{title}</span>
        <span className="rounded-full border border-[#ececf0] bg-white px-2 py-px text-[11.5px] font-medium text-zinc-600 tabular-nums">{count}</span>
      </h3>
      {count === 0 ? (
        <p className={cn("flex flex-1 items-center justify-center rounded-xl border border-dashed border-zinc-200 px-3 py-6 text-center text-[12.5px]", calm ? "font-semibold text-emerald-700" : "text-zinc-500")}>
          {empty}
        </p>
      ) : (
        <ul className="space-y-2">
          {children && Array.isArray(children) ? children.map((c, i) => <li key={i}>{c}</li>) : <li>{children}</li>}
          {more > 0 && (
            <li>
              <Link href={moreHref} className="block rounded-lg px-1 py-1.5 text-center text-[12.5px] font-semibold text-zinc-600 hover:text-zinc-900">
                {moreLabel(more)}
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function ArrivingCard({ row, noTable, guests }: { row: FloorReservation; noTable: string; guests: string }) {
  return (
    <Link href="/reservations" className={CARD}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-bold text-zinc-900 tabular-nums">{formatTime(row.at, "Asia/Dhaka")}</span>
        {!row.tableLabel && <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[11px] font-semibold text-orange-700">{noTable}</span>}
        {row.tableLabel && <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-700">{row.tableLabel}</span>}
      </span>
      <span className="mt-0.5 block truncate text-[13px] font-medium text-zinc-800">{row.name}</span>
      <span className="block text-[12px] text-zinc-500">{guests}</span>
    </Link>
  );
}

function SeatedCard({ table, eyebrow, guests }: { table: FloorTable; eyebrow: string; guests: string }) {
  const order = table.order!;
  return (
    <Link href={orderHref(order.id)} className={CARD}>
      <span className="block text-[10px] leading-none font-bold tracking-[.14em] text-zinc-400 uppercase">{eyebrow}</span>
      <span className="mt-1 block truncate text-[20px] leading-none font-extrabold tracking-tight text-zinc-900 tabular-nums">{table.label}</span>
      <span className="mt-1.5 flex items-center justify-between gap-2 text-[12.5px]">
        <span className="text-zinc-500">{guests}</span>
        <span className="font-bold text-zinc-900 tabular-nums">{formatTaka(order.totalTaka)}</span>
      </span>
    </Link>
  );
}

function NeedsCard({ table, eyebrow, tag }: { table: FloorTable; eyebrow: string; tag: string }) {
  const order = table.order;
  const href = order ? orderHref(order.id, table.status === "bill_requested" ? "bill" : undefined) : "/incoming";
  return (
    <Link href={href} className={cn(CARD, "relative overflow-hidden pl-4")}>
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-[3px]", STRIPE[table.status])} />
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-[10px] leading-none font-bold tracking-[.14em] text-zinc-400 uppercase">{eyebrow}</span>
          <span className="mt-1 block truncate text-[20px] leading-none font-extrabold tracking-tight text-zinc-900 tabular-nums">{table.label}</span>
        </span>
        <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold", TAG[table.status])}>{tag}</span>
      </span>
      {order && <span className="mt-1.5 block text-right text-[12.5px] font-bold text-zinc-900 tabular-nums">{formatTaka(order.totalTaka)}</span>}
    </Link>
  );
}

function ParcelCard({ parcel, status }: { parcel: FloorParcel; status: string }) {
  return (
    <Link href={orderHref(parcel.id)} className={CARD}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-[20px] leading-none font-extrabold tracking-tight text-zinc-900 tabular-nums">#{parcel.tokenNo ?? parcel.number}</span>
        <span className="text-[13px] font-bold text-zinc-900 tabular-nums">{formatTaka(parcel.totalTaka)}</span>
      </span>
      <span className="mt-1.5 block text-[12px] text-zinc-500">{status}</span>
    </Link>
  );
}
