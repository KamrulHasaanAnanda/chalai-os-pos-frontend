"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Children, type CSSProperties, type ReactNode } from "react";
import type { Floor, FloorParcel, FloorReservation, FloorTable, TableStatus } from "@/lib/api/types";
import { formatTaka, formatTime } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { STATUS_SORT } from "@/lib/table-card-config";
import { cn } from "@/lib/utils";

/** The most cards one column draws before it says "+N more". */
const MAX_CARDS = 6;

const CARD =
  "block rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] px-3.5 py-3 text-left whitespace-nowrap transition-colors duration-150 hover:border-slate-300 hover:bg-neutral-50 focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none";

const TAG: Partial<Record<TableStatus, string>> = {
  needs_approval: "bg-amber-50 text-amber-800",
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
    <section aria-labelledby="live-board" className="rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-5">
      <header className="mb-3 flex items-center gap-2">
        <h2 id="live-board" className="flex-1 text-[17px] font-medium text-[#111827]">
          {t("title")}
        </h2>
        <Link
          href="/tables"
          className="inline-flex min-h-11 items-center rounded-md px-2 text-[13.5px] font-medium text-[#e2531f] focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none"
        >
          {t("allTables")}
        </Link>
      </header>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-3">
        <Column accent="#7c3aed" title={t("arriving")} count={arriving.length} empty={t("emptyArriving")} more={arriving.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/reservations">
          {arriving.slice(0, MAX_CARDS).map((row) => (
            <ArrivingCard key={row.id} row={row} noTable={t("noTable")} guests={t("guests", { n: row.partySize })} />
          ))}
        </Column>

        <Column accent="#e2531f" title={t("seated")} count={seated.length} empty={t("emptySeated")} more={seated.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/tables">
          {seated.slice(0, MAX_CARDS).map((table) => (
            <SeatedCard key={table.id} table={table} eyebrow={tCard("eyebrow")} guests={t("guests", { n: table.order?.guestCount ?? table.seats })} />
          ))}
        </Column>

        <Column accent="#d97706" title={t("needs")} count={needs.length} empty={t("allGood")} more={needs.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/tables">
          {needs.slice(0, MAX_CARDS).map((table) => (
            <NeedsCard key={table.id} table={table} eyebrow={tCard("eyebrow")} tag={tStatus(table.status)} />
          ))}
        </Column>

        <Column accent="#0284c7" title={t("takeaway")} count={parcels.length} empty={t("emptyTakeaway")} more={parcels.length - MAX_CARDS} moreLabel={(n) => t("more", { n })} moreHref="/orders">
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
  accent,
  title,
  count,
  empty,
  more,
  moreLabel,
  moreHref,
  children,
}: {
  accent: string;
  title: string;
  count: number;
  empty: string;
  more: number;
  moreLabel: (n: number) => string;
  moreHref: string;
  children: ReactNode;
}) {
  return (
    <div
      className="min-w-0 rounded-lg border border-[#e5e7eb] bg-white p-3"
      style={{ "--c": accent } as CSSProperties}
    >
      <h3 className="mb-3 flex items-center gap-2.5 text-[13.5px] font-medium text-[#111827]">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-[var(--c)]" />
        <span className="min-w-0 flex-1">{title}</span>
        <span className="min-w-6 rounded-full bg-gray-100 px-2 py-px text-center text-[12px] font-medium text-gray-700 tabular-nums">{count}</span>
      </h3>
      {count === 0 ? (
        <p className="flex min-h-[72px] items-center justify-center rounded-md border border-dashed border-[#e5e7eb] bg-neutral-50 px-3 text-center text-[13.5px] font-normal text-gray-400">
          {empty}
        </p>
      ) : (
        <ul className="space-y-2">
          {Children.toArray(children).map((c, i) => (
            <li key={i}>{c}</li>
          ))}
          {more > 0 && (
            <li>
              <Link href={moreHref} className="block rounded-lg px-1 py-2 text-center text-[12.5px] font-medium text-gray-500 hover:text-[#111827] focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none">
                {moreLabel(more)}
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

const EYEBROW = "block text-[10.5px] leading-none font-medium tracking-[.14em] text-gray-400 uppercase";

function ArrivingCard({ row, noTable, guests }: { row: FloorReservation; noTable: string; guests: string }) {
  return (
    <Link href="/reservations" className={CARD}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-medium text-[#111827] tabular-nums">{formatTime(row.at, "Asia/Dhaka")}</span>
        {row.tableLabel ? (
          <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-700">{row.tableLabel}</span>
        ) : (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">{noTable}</span>
        )}
      </span>
      <span className="mt-0.5 block truncate text-[13.5px] font-medium text-[#111827] capitalize">{row.name}</span>
      <span className="block text-[12.5px] font-normal text-gray-500">{guests}</span>
    </Link>
  );
}

function SeatedCard({ table, eyebrow, guests }: { table: FloorTable; eyebrow: string; guests: string }) {
  const order = table.order!;
  return (
    <Link href={orderHref(order.id)} className={CARD}>
      <span className={EYEBROW}>{eyebrow}</span>
      <span className="mt-1 block truncate text-[20px] leading-none font-medium text-[#111827] tabular-nums">{table.label}</span>
      <span className="mt-2 flex items-center justify-between gap-3 text-[13px]">
        <span className="font-normal text-gray-500">{guests}</span>
        <span className="font-medium text-[#111827] tabular-nums">{formatTaka(order.totalTaka)}</span>
      </span>
    </Link>
  );
}

function NeedsCard({ table, eyebrow, tag }: { table: FloorTable; eyebrow: string; tag: string }) {
  const order = table.order;
  const href = order ? orderHref(order.id, table.status === "bill_requested" ? "bill" : undefined) : "/incoming";
  return (
    <Link href={href} className={CARD}>
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className={EYEBROW}>{eyebrow}</span>
          <span className="mt-1 block truncate text-[20px] leading-none font-medium text-[#111827] tabular-nums">{table.label}</span>
        </span>
        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium", TAG[table.status])}>{tag}</span>
      </span>
      {order && <span className="mt-2 block text-right text-[13px] font-medium text-[#111827] tabular-nums">{formatTaka(order.totalTaka)}</span>}
    </Link>
  );
}

function ParcelCard({ parcel, status }: { parcel: FloorParcel; status: string }) {
  return (
    <Link href={orderHref(parcel.id)} className={CARD}>
      <span className="flex items-center justify-between gap-3">
        <span className="text-[20px] leading-none font-medium text-[#111827] tabular-nums">#{parcel.tokenNo ?? parcel.number}</span>
        <span className="text-[13px] font-medium text-[#111827] tabular-nums">{formatTaka(parcel.totalTaka)}</span>
      </span>
      <span className="mt-2 block text-[12.5px] font-normal text-gray-500">{status}</span>
    </Link>
  );
}
