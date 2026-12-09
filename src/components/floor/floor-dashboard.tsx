"use client";

import { openOrder } from "@/actions/orders";
import { AttendanceBar } from "@/components/attendance-bar";
import { Notice } from "@/components/app/field";
import { ActionTile } from "@/components/floor/action-tile";
import { AttentionList } from "@/components/floor/attention-list";
import { FloorMap, type FloorFilter } from "@/components/floor/floor-map";
import { KpiRing } from "@/components/floor/kpi-ring";
import { LiveClock, useTodayLabel } from "@/components/floor/live-clock";
import { SessionPill } from "@/components/floor/session-pill";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useSessionControls } from "@/components/session-bar";
import type { Floor, FloorReservation, User } from "@/lib/api/types";
import { formatTaka, formatTime, hasStarted } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";

/** The Floor screen: same floor payload, session and attendance actions, new layout. */
export function FloorDashboard({
  floor,
  user,
  timeZone,
  errorMessage,
  receipt,
}: {
  floor: Floor;
  user: User;
  timeZone?: string;
  errorMessage?: string;
  receipt?: string;
}) {
  const t = useTranslations("floor");
  const tSession = useTranslations("session");
  const tRoles = useTranslations("roles");
  const zone = timeZone ?? "Asia/Dhaka";
  const today = useTodayLabel(zone);
  const [filter, setFilter] = useState<FloorFilter>("all");
  const session = useSessionControls(user.id, user.role === "owner" || user.role === "manager");
  const live = session.session && session.session !== "pending" ? session.session : null;

  const all = floor.areas.flatMap((area) => area.tables);
  const count = (status: string) => all.filter((table) => table.status === status).length;
  const busy = all.filter((table) => table.status !== "free");
  const openOrders = busy.filter((table) => table.order);
  const openBills = openOrders.length + (floor.parcels?.length ?? 0) + (floor.pickups?.length ?? 0);
  const openTaka =
    openOrders.reduce((sum, table) => sum + (table.order?.totalTaka ?? 0), 0) +
    (floor.parcels ?? []).reduce((sum, parcel) => sum + parcel.totalTaka, 0) +
    (floor.pickups ?? []).reduce((sum, pickup) => sum + pickup.totalTaka, 0);
  const seatsUsed = busy.reduce((sum, table) => sum + (table.order?.guestCount ?? table.seats), 0);
  const seatsAll = all.reduce((sum, table) => sum + table.seats, 0);
  const reservations = floor.reservations ?? [];
  const bookedSeats = reservations.reduce((sum, row) => sum + row.partySize, 0);
  const busyShare = all.length ? Math.round((busy.length / all.length) * 100) : 0;
  const seatShare = seatsAll ? Math.round((seatsUsed / seatsAll) * 100) : 0;
  const billShare = openBills > 0 ? 100 : 0;
  const bookShare = reservations.length > 0 ? Math.min(100, reservations.length * 25) : 0;

  return (
    <div className="space-y-5">
      {session.dialogs}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#e2531f] to-[#ff7a3d] text-white shadow-[0_8px_18px_-10px_rgb(226_83_31/0.8)]"
          >
            <Icon name="grid" className="size-7" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight text-zinc-950">{t("title")}</h1>
            <p className="mt-0.5 truncate text-[13.5px] text-zinc-500">
              {t("subtitle", { name: user.name, role: tRoles(user.role), when: today })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {receipt && (
            <Button asChild variant="outline" className="h-11 rounded-xl px-4 font-semibold">
              <Link href={orderHref(receipt, "receipt")}>
                <Icon name="printer" />
                {t("printLast")}
              </Link>
            </Button>
          )}
          <SessionPill
            session={session.session}
            duration={session.duration}
            minutes={session.minutes}
            onEnd={session.openEnd}
            starting={session.starting}
            startError={session.startError}
            opening={session.opening}
            onOpening={session.setOpening}
            openingInvalid={session.openingInvalid}
            onStart={() => void session.start()}
          />
          <LiveClock timeZone={zone} label={t("clock")} />
        </div>
      </header>

      {errorMessage && <Notice>{errorMessage}</Notice>}
      {session.soFarError && (
        <p role="alert" className="text-[13.5px] font-medium text-red-700">
          {tSession("reportFailed")}
        </p>
      )}

      <div className="grid grid-cols-3 gap-2.5 lg:grid-cols-6">
        <ActionTile primary icon="utensils" label={t("actions.dineIn")} hint={t("actions.dineInHint")} href="/tables" />
        <form action={openOrder} className="contents">
          <ActionTile type="submit" icon="bag" tone="amber" label={t("takeaway")} hint={t("actions.takeawayHint")} />
        </form>
        <ActionTile icon="receipt" tone="blue" label={t("actions.orders")} hint={t("actions.ordersHint", { n: openBills })} href="/orders" />
        <ActionTile
          icon="swap"
          tone="zinc"
          label={t("actions.cash")}
          hint={t("actions.cashHint")}
          disabled={!live}
          onClick={session.openCash}
        />
        <ActionTile
          icon="chart"
          tone="emerald"
          label={t("actions.report")}
          hint={t("actions.reportHint")}
          disabled={!live}
          onClick={() => void session.showSoFar()}
        />
        <ActionTile
          icon="calendarDays"
          tone="violet"
          label={t("actions.reservations")}
          hint={t("actions.reservationsHint", { n: reservations.length })}
          href="/reservations"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <KpiRing label={t("stats.busy")} value={`${busy.length}/${all.length}`} center={`${busyShare}%`} percent={busyShare} color="#e2531f" />
        <KpiRing label={t("stats.seats")} value={`${seatsUsed}/${seatsAll}`} center={`${seatShare}%`} percent={seatShare} color="#2563eb" />
        <KpiRing label={t("stats.open")} value={formatTaka(openTaka)} center={String(openBills)} percent={billShare} color="#15803d" />
        <KpiRing label={t("stats.booked")} value={String(bookedSeats)} center={String(reservations.length)} percent={bookShare} color="#7c3aed" />
      </div>

      <div className="flex flex-col gap-4 min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,1fr)_340px] min-[1100px]:items-start">
        <div className="order-2 min-[1100px]:order-1">
          <FloorMap areas={floor.areas} filter={filter} onFilter={setFilter} />
        </div>
        <div className="order-1 flex flex-col gap-3 min-[1100px]:order-2">
          {timeZone ? (
            <AttendanceBar
              isStaff={user.role !== "owner"}
              canGiveAdvance={user.role === "owner" || user.role === "manager"}
              timeZone={timeZone}
              render={({ banner, staff }) => (
                <>
                  {banner}
                  <AttentionList
                    title={t("attention")}
                    onPick={(key) => {
                      if (key === "food_ready" || key === "bill_requested") {
                        setFilter(key);
                        document.getElementById("floor-map")?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }}
                    items={[
                      {
                        key: "needs_approval",
                        label: t("counters.needsApproval"),
                        count: count("needs_approval"),
                        icon: "shieldAlert",
                        href: "/incoming",
                        chip: "bg-red-50 text-red-600",
                      },
                      {
                        key: "food_ready",
                        label: t("counters.foodReady"),
                        count: count("food_ready"),
                        icon: "checkCircle",
                        chip: "bg-emerald-50 text-emerald-700",
                      },
                      {
                        key: "bill_requested",
                        label: t("counters.billRequested"),
                        count: count("bill_requested"),
                        icon: "receipt",
                        chip: "bg-blue-50 text-blue-700",
                      },
                    ]}
                  />
                  <Reservations reservations={reservations} />
                  {staff}
                </>
              )}
            />
          ) : (
            <>
              <AttentionList
                title={t("attention")}
                onPick={(key) => {
                  if (key === "food_ready" || key === "bill_requested") setFilter(key);
                }}
                items={[
                  {
                    key: "needs_approval",
                    label: t("counters.needsApproval"),
                    count: count("needs_approval"),
                    icon: "shieldAlert",
                    href: "/incoming",
                    chip: "bg-red-50 text-red-600",
                  },
                  {
                    key: "food_ready",
                    label: t("counters.foodReady"),
                    count: count("food_ready"),
                    icon: "checkCircle",
                    chip: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    key: "bill_requested",
                    label: t("counters.billRequested"),
                    count: count("bill_requested"),
                    icon: "receipt",
                    chip: "bg-blue-50 text-blue-700",
                  },
                ]}
              />
              <Reservations reservations={reservations} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Reservations({ reservations }: { reservations: FloorReservation[] }) {
  const t = useTranslations("floor.reservations");
  return (
    <section aria-labelledby="reservations-title" className="rounded-2xl border border-[#ececf0] bg-white p-4">
      <header className="mb-3 flex items-center gap-2">
        <h2 id="reservations-title" className="flex-1 text-[15px] font-extrabold tracking-tight text-zinc-950">
          {t("title")}
        </h2>
        <Link
          href="/reservations"
          className="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-[13.5px] font-semibold text-[#e2531f] focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none"
        >
          {t("allShort")}
          <Icon name="arrow" className="size-4" />
        </Link>
      </header>
      {reservations.length === 0 ? (
        <div className="flex flex-col items-center px-3 py-6 text-center">
          <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
            <Icon name="calendarDays" className="size-5" />
          </span>
          <p className="mt-2 text-[13.5px] text-zinc-500">{t("empty")}</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {reservations.map((row) => {
            const started = hasStarted(row.at);
            return (
              <li key={row.id} className={cn("flex min-h-11 items-center gap-2.5 rounded-xl px-1", started && "bg-cyan-50")}>
                <span className="w-16 shrink-0 text-[13px] font-bold text-zinc-900 tabular-nums">{formatTime(row.at, "Asia/Dhaka")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-zinc-900">{row.name}</span>
                  <span className="text-[12px] text-zinc-500">{t("people", { n: row.partySize })}</span>
                </span>
                <span className={cn("shrink-0 rounded-lg px-2 py-1 text-[12px] font-bold", row.tableLabel ? "bg-zinc-950 text-white" : "bg-amber-50 text-amber-800")}>
                  {row.tableLabel ?? t("noTable")}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
