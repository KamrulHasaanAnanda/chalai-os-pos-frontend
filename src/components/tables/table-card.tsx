"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { openOrder } from "@/actions/orders";
import { Icon, type IconName } from "@/components/icons";
import type { FloorTable, TableStatus } from "@/lib/api/types";
import { formatTaka, minutesSince } from "@/lib/format";
import { orderHref, withParams } from "@/lib/paths";
import {
  TABLE_SEATED_CRITICAL_MINUTES,
  TABLE_SEATED_WARN_MINUTES,
  TABLE_STATUS_STRIP,
  TABLE_STALE_ORDER_HOURS,
} from "@/lib/table-card-config";
import type { TableDensity } from "@/lib/table-card-config";
import { cn } from "@/lib/utils";

const PILL: Record<TableStatus, string> = {
  free: "bg-zinc-100 text-zinc-700 ring-1 ring-zinc-200 ring-inset",
  occupied: "bg-white/15 text-white",
  needs_approval: "bg-orange-500 text-white",
  food_ready: "bg-emerald-600 text-white",
  bill_requested: "bg-blue-600 text-white",
};

const ICON: Record<TableStatus, IconName> = {
  free: "plus",
  occupied: "users",
  needs_approval: "bell",
  food_ready: "checkCircle",
  bill_requested: "receipt",
};

const SURFACE: Record<TableStatus, string> = {
  free: "border-[#ececf0] bg-white text-zinc-900 shadow-xs hover:border-orange-300",
  occupied: "border-zinc-900 bg-zinc-900 text-white shadow-sm",
  needs_approval: "border-orange-300 bg-orange-50 text-zinc-900 shadow-sm",
  food_ready: "border-emerald-400 bg-emerald-50 text-zinc-900 shadow-sm",
  bill_requested: "border-blue-400 bg-blue-50 text-zinc-900 shadow-sm",
};

/** Size per density. Compact drops the eyebrow and the seat row. */
const DENSITY = {
  large: { min: "min-h-44", pad: "p-[18px] pb-3.5", number: "text-[46px]", seat: "size-[15px]", eyebrow: true, seats: true },
  comfortable: { min: "min-h-36", pad: "p-4 pb-3", number: "text-[34px]", seat: "size-3", eyebrow: true, seats: true },
  compact: { min: "min-h-28", pad: "p-3 pb-2.5", number: "text-[26px]", seat: "size-3", eyebrow: false, seats: false },
} as const;

const MAX_SEATS = 16;

type Variant = "compact" | "large";

function primaryAction(
  status: TableStatus,
  orderId: string,
): { href: string; labelKey: "addOrder" | "approve" | "markServed" | "printBill" | "markPaid" } | null {
  if (status === "free") return null;
  if (status === "needs_approval") return { href: orderHref(orderId), labelKey: "approve" };
  if (status === "food_ready") return { href: orderHref(orderId), labelKey: "markServed" };
  if (status === "bill_requested") return { href: orderHref(orderId, "bill"), labelKey: "printBill" };
  return {
    href: withParams(orderHref(orderId), { tab: "add" }),
    labelKey: "addOrder",
  };
}

export function TableCard({
  table,
  variant,
  density = "large",
  nowMs,
  back = "/tables",
}: {
  table: FloorTable;
  variant: Variant;
  density?: TableDensity;
  nowMs: number;
  back?: "/floor" | "/tables";
}) {
  const t = useTranslations("floor.tableCard");
  const tStatus = useTranslations("tableStatus");
  const busy = table.status !== "free";
  const large = busy && variant === "large";
  const order = table.order;
  const minutes = order ? minutesSince(order.openedAt, nowMs) : 0;
  const stale = Boolean(order && minutes >= TABLE_STALE_ORDER_HOURS * 60);
  const timeClass =
    minutes >= TABLE_SEATED_CRITICAL_MINUTES
      ? "text-red-600"
      : minutes >= TABLE_SEATED_WARN_MINUTES
        ? "text-amber-600"
        : busy && table.status === "occupied"
          ? "text-zinc-300"
          : "text-muted-foreground";
  const timeLabel =
    minutes < 60
      ? t("minutes", { n: minutes })
      : t("hours", { h: Math.floor(minutes / 60), m: minutes % 60 });

  const itemsTotal = order?.itemsTotal ?? 0;
  const itemsServed = order?.itemsServed ?? 0;
  const progress =
    itemsTotal > 0 ? Math.min(100, Math.round((itemsServed / itemsTotal) * 100)) : 0;
  const guestCount = order?.guestCount ?? null;
  const waiter = order?.waiterName?.trim() || null;
  const readyCount = order?.readyCount ?? 0;
  const action = order ? primaryAction(table.status, order.id) : null;

  const label = t("aria", { table: table.label, status: tStatus(table.status) });
  const dim = DENSITY[density];
  const filled = busy ? Math.min(table.seats, guestCount ?? table.seats) : 0;

  const body = (
    <CardSurface
      large={large}
      table={table}
      dim={dim}
      ariaLabel={label}
      interactive={!large}
      orderId={order?.id}
    >
      <CardHeader
        table={table}
        large={large}
        busy={busy}
        tStatus={tStatus}
        guestCount={guestCount}
        waiter={waiter}
        dim={dim}
        seatsFilled={filled}
        linkTable={large && !!order}
        orderId={order?.id}
      />
      {order ? (
        <div className={cn("relative z-10 space-y-2 pt-3")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={cn(
                "font-bold tabular-nums",
                large ? "text-xl" : "text-base",
                table.status === "occupied" ? "text-white" : "text-zinc-900",
              )}
            >
              {formatTaka(order.totalTaka)}
            </span>
            <span className={cn("flex items-center gap-1 text-[13px] font-medium tabular-nums", timeClass)}>
              <Icon name="clock" className="size-3.5" />
              {timeLabel}
            </span>
          </div>
          {large && itemsTotal > 0 ? (
            <div>
              <p className="text-[12.5px] font-medium text-muted-foreground">
                {t("servedProgress", { served: itemsServed, total: itemsTotal })}
              </p>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-zinc-200">
                <span
                  className="block h-full rounded-full bg-emerald-500 transition-[width]"
                  style={{ width: `${progress}%` }}
                />
              </span>
            </div>
          ) : null}
          {large && readyCount > 0 ? (
            <span className="inline-flex w-fit rounded-full bg-emerald-600 px-2.5 py-0.5 text-[12px] font-semibold text-white">
              {t("readyBadge", { n: readyCount })}
            </span>
          ) : null}
          {stale ? (
            <p className="rounded-md bg-red-100 px-2 py-1 text-[12px] font-semibold text-red-800">
              {t("staleWarning")}
            </p>
          ) : null}
          {large && action ? (
            <Link
              href={action.href}
              className="inline-flex h-11 min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 text-[14px] font-semibold text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              {t(action.labelKey)}
            </Link>
          ) : null}
          {large && order ? <OverflowMenu orderId={order.id} /> : null}
        </div>
      ) : null}
      <p
        className={cn(
          "relative z-10 mt-auto flex items-center justify-between border-t border-dashed pt-2.5 text-[14px] font-semibold",
          table.status === "occupied" ? "border-white/20 text-zinc-300" : "border-[#ececf0] text-zinc-600",
          order ? "mt-3" : "pt-2.5",
        )}
      >
        <span className="flex items-center gap-1.5">
          <Icon name="seat" className="size-3.5" />
          {t("seats", { n: table.seats })}
        </span>
        {!order ? (
          <span className="flex items-center gap-0.5 font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <Icon name="plus" className="size-3.5" />
            {t("open")}
          </span>
        ) : null}
      </p>
    </CardSurface>
  );

  if (order && !large) {
    return (
      <Link
        href={orderHref(order.id)}
        aria-label={label}
        className="block min-h-11 rounded-[20px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-orange-500/30"
      >
        {body}
      </Link>
    );
  }
  if (order) return <div className="min-h-11">{body}</div>;

  return (
    <form action={openOrder} className="min-h-11">
      <input type="hidden" name="tableId" value={table.id} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        aria-label={label}
        className="block w-full min-h-11 rounded-[20px] text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-orange-500/30"
      >
        {body}
      </button>
    </form>
  );
}

function CardSurface({
  children,
  table,
  large,
  dim,
  ariaLabel,
  interactive,
  orderId,
}: {
  children: ReactNode;
  table: FloorTable;
  large: boolean;
  dim: (typeof DENSITY)[TableDensity];
  ariaLabel: string;
  interactive: boolean;
  orderId?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-[20px] border-[1.5px] text-left",
        "transition-[transform,box-shadow,border-color] duration-150 motion-reduce:transition-none",
        "hover:-translate-y-[3px] hover:shadow-[0_14px_28px_-12px_rgba(226,83,31,.35)] motion-reduce:hover:translate-y-0",
        !large && "active:scale-[.98] motion-reduce:active:scale-100",
        SURFACE[table.status],
        dim.min,
        dim.pad,
      )}
    >
      {/* A soft highlight in the top-right corner. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(255,122,61,.10),transparent_55%)]"
      />
      {/* The status bar: inset from both sides, rounded at the bottom. */}
      <span
        aria-hidden
        className={cn("absolute inset-x-[18px] top-0 h-[5px] rounded-b-full", TABLE_STATUS_STRIP[table.status])}
      />
      {interactive && orderId ? (
        <Link
          href={orderHref(orderId)}
          aria-label={ariaLabel}
          className="absolute inset-0 z-0 rounded-[20px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-orange-500/30"
        />
      ) : null}
      {children}
    </div>
  );
}

function CardHeader({
  table,
  large,
  busy,
  tStatus,
  guestCount,
  waiter,
  dim,
  seatsFilled,
  linkTable,
  orderId,
}: {
  table: FloorTable;
  large: boolean;
  busy: boolean;
  tStatus: (s: TableStatus) => string;
  guestCount: number | null;
  waiter: string | null;
  dim: (typeof DENSITY)[TableDensity];
  seatsFilled: number;
  linkTable: boolean;
  orderId?: string;
}) {
  const t = useTranslations("floor.tableCard");
  const pulse = table.status === "needs_approval" || table.status === "food_ready";
  const dark = table.status === "occupied";

  const number = (
    <span
      className={cn(
        "min-w-0 truncate tabular-nums leading-none",
        dim.number,
        "font-extrabold tracking-[-.04em]",
        dark ? "text-white" : "text-zinc-900",
      )}
      title={table.label}
    >
      {table.label}
    </span>
  );

  return (
    <div className="relative z-10 flex flex-col gap-1.5 pt-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {dim.eyebrow ? (
            <span className={cn("mb-1 block text-[10px] font-bold tracking-[.14em] uppercase", dark ? "text-zinc-400" : "text-zinc-400")}>
              {t("eyebrow")}
            </span>
          ) : null}
          {linkTable && orderId ? (
            <Link href={orderHref(orderId)} className="block min-w-0 hover:underline">
              {number}
            </Link>
          ) : (
            number
          )}
        </div>
        <span
          className={cn(
            "inline-flex min-h-[26px] shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-semibold",
            PILL[table.status],
            pulse && "animate-pulse",
          )}
        >
          {busy ? <Icon name={ICON[table.status]} className="size-3.5" /> : null}
          {tStatus(table.status)}
        </span>
      </div>
      {large && busy ? (
        <div
          className={cn(
            "text-[12.5px] font-medium",
            dark ? "text-zinc-300" : "text-muted-foreground",
          )}
        >
          {guestCount != null ? (
            <span>{t("guestsSeats", { guests: guestCount, seats: table.seats })}</span>
          ) : (
            <span>{t("seats", { n: table.seats })}</span>
          )}
          {waiter ? (
            <span className={cn("mt-0.5 block truncate", dark ? "text-zinc-400" : "")}>
              {t("waiter", { name: waiter })}
            </span>
          ) : null}
        </div>
      ) : null}
      {dim.seats ? <SeatRow seats={table.seats} filled={seatsFilled} size={dim.seat} dark={dark} /> : null}
    </div>
  );
}

/** One box per seat (up to 16): orange where someone sits, grey where it is free. */
function SeatRow({ seats, filled, size, dark }: { seats: number; filled: number; size: string; dark: boolean }) {
  const shown = Math.min(seats, MAX_SEATS);
  return (
    <div aria-hidden className="mt-2 flex flex-wrap items-center gap-1">
      {Array.from({ length: shown }, (_, i) => (
        <span
          key={i}
          className={cn(
            size,
            "rounded-[5px] border",
            i < filled
              ? "border-orange-500 bg-orange-500"
              : dark
                ? "border-white/25 bg-white/10"
                : "border-[#dedee3] bg-[#f4f4f6]",
          )}
        />
      ))}
      {seats > MAX_SEATS ? <span className="ml-0.5 text-[11px] font-semibold text-zinc-400">+{seats - MAX_SEATS}</span> : null}
    </div>
  );
}

function OverflowMenu({ orderId }: { orderId: string }) {
  const t = useTranslations("floor.tableCard");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  return (
    <div ref={ref} className="relative z-10 flex justify-end">
      <button
        type="button"
        className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-zinc-200 bg-white text-lg font-bold text-zinc-700"
        aria-expanded={open}
        aria-label={t("moreLabel")}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        ⋯
      </button>
      {open ? (
        <ul
          role="menu"
          className="absolute top-12 right-0 z-20 min-w-[10.5rem] overflow-hidden rounded-lg border bg-white py-1 shadow-lg"
        >
          <li>
            <Link
              role="menuitem"
              href={orderHref(orderId)}
              className="block px-3 py-2.5 text-[13.5px] font-medium hover:bg-zinc-50"
            >
              {t("moreMove")}
            </Link>
          </li>
          <li>
            <Link
              role="menuitem"
              href={orderHref(orderId)}
              className="block px-3 py-2.5 text-[13.5px] font-medium hover:bg-zinc-50"
            >
              {t("moreMerge")}
            </Link>
          </li>
          <li>
            <Link
              role="menuitem"
              href={orderHref(orderId)}
              className="block px-3 py-2.5 text-[13.5px] font-medium text-red-700 hover:bg-red-50"
            >
              {t("moreCancel")}
            </Link>
          </li>
        </ul>
      ) : null}
    </div>
  );
}