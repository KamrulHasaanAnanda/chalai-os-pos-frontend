"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  occupied: "bg-[#e2531f] text-white",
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
  free: "border-[#ececf0] bg-white shadow-xs hover:border-orange-300",
  occupied: "border-[#ffc9ad] bg-[#fff7f2] shadow-sm",
  needs_approval: "border-orange-300 bg-orange-50 shadow-sm",
  food_ready: "border-emerald-400 bg-emerald-50 shadow-sm",
  bill_requested: "border-blue-400 bg-blue-50 shadow-sm",
};

/** The border of the ⋯ button, one step lighter than the card's own. */
const MENU_BORDER: Record<TableStatus, string> = {
  free: "border-zinc-200",
  occupied: "border-[#ffd9c7]",
  needs_approval: "border-orange-200",
  food_ready: "border-emerald-200",
  bill_requested: "border-blue-200",
};

/** Every card in a density is exactly this tall, whatever its state. */
const DENSITY = {
  large: { h: "h-[190px]", pad: "p-[18px] pb-3.5", free: "text-[46px]", busy: "text-[40px]", seat: "size-[15px]", btn: "h-10", btnSize: "size-10", eyebrow: true, seats: true },
  comfortable: { h: "h-[176px]", pad: "p-4 pb-3", free: "text-[34px]", busy: "text-[32px]", seat: "size-3", btn: "h-9", btnSize: "size-9", eyebrow: true, seats: true },
  compact: { h: "h-[150px]", pad: "p-3 pb-2.5", free: "text-[26px]", busy: "text-[26px]", seat: "size-3", btn: "h-9", btnSize: "size-9", eyebrow: false, seats: false },
} as const;

const MAX_SEATS = 16;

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
  density = "large",
  nowMs,
  back = "/tables",
}: {
  table: FloorTable;
  /** Kept for callers; busy and free cards now share one layout and height. */
  variant?: "compact" | "large";
  density?: TableDensity;
  nowMs: number;
  back?: "/floor" | "/tables";
}) {
  const t = useTranslations("floor.tableCard");
  const tStatus = useTranslations("tableStatus");
  const busy = table.status !== "free";
  const order = table.order;
  const dim = DENSITY[density];
  const minutes = order ? minutesSince(order.openedAt, nowMs) : 0;
  const stale = Boolean(order && minutes >= TABLE_STALE_ORDER_HOURS * 60);
  const timeClass =
    minutes >= TABLE_SEATED_CRITICAL_MINUTES
      ? "text-red-600"
      : minutes >= TABLE_SEATED_WARN_MINUTES
        ? "text-amber-600"
        : "text-zinc-500";
  const timeLabel =
    minutes < 60
      ? t("minutes", { n: minutes })
      : t("hours", { h: Math.floor(minutes / 60), m: minutes % 60 });
  const guestCount = order?.guestCount ?? null;
  // Seats in use: the guests when the order says how many, else the whole table.
  const filled = busy ? Math.min(table.seats, guestCount ?? table.seats) : 0;
  const action = order ? primaryAction(table.status, order.id) : null;
  const label = t("aria", { table: table.label, status: tStatus(table.status) });
  const pulse = table.status === "needs_approval" || table.status === "food_ready";

  const number = (
    <span
      className={cn(busy ? dim.busy : dim.free, "block min-w-0 truncate leading-none font-extrabold tracking-[-.04em] text-zinc-900 tabular-nums")}
      title={table.label}
    >
      {table.label}
    </span>
  );

  const body = (
    <div
      className={cn(
        "group relative flex w-full flex-col justify-between overflow-hidden rounded-[20px] border-[1.5px] text-left text-zinc-900",
        "transition-[transform,box-shadow,border-color] duration-150 motion-reduce:transition-none",
        "hover:-translate-y-[3px] hover:shadow-[0_14px_28px_-12px_rgba(226,83,31,.35)] motion-reduce:hover:translate-y-0",
        !busy && "active:scale-[.98] motion-reduce:active:scale-100",
        SURFACE[table.status],
        dim.h,
        dim.pad,
      )}
    >
      {/* A soft highlight in the top-right corner. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(255,122,61,.10),transparent_55%)]" />
      {/* The status bar: inset from both sides, rounded at the bottom. */}
      <span aria-hidden className={cn("absolute inset-x-[18px] top-0 h-[5px] rounded-b-full", TABLE_STATUS_STRIP[table.status])} />

      {/* 1. Table number on the left, status on the right. */}
      <div className="relative z-10 flex items-start justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          {dim.eyebrow ? <span className="mb-1.5 block text-[10px] leading-none font-bold tracking-[.14em] text-zinc-400 uppercase">{t("eyebrow")}</span> : null}
          {order ? (
            <Link href={orderHref(order.id)} className="block min-w-0 hover:underline focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none">
              {number}
            </Link>
          ) : (
            number
          )}
        </div>
        <span className={cn("inline-flex min-h-[26px] shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-semibold", PILL[table.status], pulse && "animate-pulse")}>
          {busy ? <Icon name={ICON[table.status]} className="size-3.5" /> : null}
          {tStatus(table.status)}
        </span>
      </div>

      {/* 2. One box per seat. */}
      {dim.seats ? <SeatRow seats={table.seats} filled={filled} size={dim.seat} /> : null}

      {order ? (
        <>
          {/* 3. Bill and time. */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="text-[16px] font-bold tabular-nums">{formatTaka(order.totalTaka)}</span>
            <span className={cn("flex items-center gap-1 text-[13px] font-medium tabular-nums", timeClass)} title={stale ? t("staleWarning") : undefined}>
              <Icon name="clock" className="size-[13px]" />
              {timeLabel}
            </span>
          </div>
          {/* 4. The action and the ⋯ menu. */}
          <div className="relative z-10 mt-auto flex items-center gap-2">
            {action ? (
              <Link
                href={action.href}
                className={cn("inline-flex min-w-0 flex-1 items-center justify-center rounded-xl bg-primary px-3 text-[14px] font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-orange-500/30 focus-visible:outline-none", dim.btn)}
              >
                <span className="truncate">{t(action.labelKey)}</span>
              </Link>
            ) : null}
            <OverflowMenu orderId={order.id} border={MENU_BORDER[table.status]} size={dim.btnSize} />
          </div>
        </>
      ) : (
        <p className="relative z-10 flex items-center justify-between border-t border-dashed border-[#ececf0] pt-2.5 text-[14px] font-semibold text-zinc-600">
          <span className="flex items-center gap-1.5">
            <Icon name="seat" className="size-3.5" />
            {t("seats", { n: table.seats })}
          </span>
          <span className="flex items-center gap-0.5 font-semibold text-primary opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
            <Icon name="plus" className="size-3.5" />
            {t("open")}
          </span>
        </p>
      )}
    </div>
  );

  if (order) return <div aria-label={label} role="group">{body}</div>;

  return (
    <form action={openOrder}>
      <input type="hidden" name="tableId" value={table.id} />
      <input type="hidden" name="back" value={back} />
      <button
        type="submit"
        aria-label={label}
        className="block min-h-11 w-full rounded-[20px] text-left focus-visible:ring-3 focus-visible:ring-orange-500/30 focus-visible:outline-none"
      >
        {body}
      </button>
    </form>
  );
}

/** One box per seat (up to 16): orange where someone sits, grey where it is free. */
function SeatRow({ seats, filled, size }: { seats: number; filled: number; size: string }) {
  const shown = Math.min(seats, MAX_SEATS);
  return (
    <div aria-hidden className="relative z-10 flex flex-wrap items-center gap-1">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className={cn(size, "rounded-[5px] border", i < filled ? "border-orange-500 bg-orange-500" : "border-[#dedee3] bg-[#f4f4f6]")} />
      ))}
      {seats > MAX_SEATS ? <span className="ml-0.5 text-[11px] font-semibold text-zinc-400">+{seats - MAX_SEATS}</span> : null}
    </div>
  );
}

/** The ⋯ menu. It is drawn in a portal: the card clips anything that spills out of it. */
function OverflowMenu({ orderId, border, size }: { orderId: string; border: string; size: string }) {
  const t = useTranslations("floor.tableCard");
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const target = e.target as Node;
      if (menu.current?.contains(target) || button.current?.contains(target)) return;
      setPos(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPos(null);
        button.current?.focus();
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle() {
    if (open) return setPos(null);
    const r = button.current!.getBoundingClientRect();
    const right = window.innerWidth - r.right;
    // Below the button, or above it when there is no room.
    setPos(r.bottom + 150 > window.innerHeight ? { bottom: window.innerHeight - r.top + 6, right } : { top: r.bottom + 6, right });
  }

  const item = "block px-3 py-2.5 text-[13.5px] font-medium hover:bg-zinc-50";
  return (
    <>
      <button
        ref={button}
        type="button"
        className={cn("inline-flex shrink-0 items-center justify-center rounded-xl border bg-white text-lg font-bold text-zinc-700 hover:bg-zinc-50 focus-visible:ring-3 focus-visible:ring-orange-500/30 focus-visible:outline-none", border, size)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("moreLabel")}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggle();
        }}
      >
        ⋯
      </button>
      {open
        ? createPortal(
            <ul
              ref={menu}
              role="menu"
              style={{ position: "fixed", ...pos }}
              className="z-[70] min-w-[10.5rem] overflow-hidden rounded-lg border bg-white py-1 shadow-lg"
            >
              <li>
                <Link role="menuitem" href={orderHref(orderId)} className={item}>
                  {t("moreMove")}
                </Link>
              </li>
              <li>
                <Link role="menuitem" href={orderHref(orderId)} className={item}>
                  {t("moreMerge")}
                </Link>
              </li>
              <li>
                <Link role="menuitem" href={orderHref(orderId)} className={cn(item, "text-red-700 hover:bg-red-50")}>
                  {t("moreCancel")}
                </Link>
              </li>
            </ul>,
            document.body,
          )
        : null}
    </>
  );
}
