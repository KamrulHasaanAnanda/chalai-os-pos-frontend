"use client";

import { openOrder } from "@/actions/orders";
import { AttendanceBar } from "@/components/attendance-bar";
import { Notice } from "@/components/app/field";
import { ActionTile } from "@/components/floor/action-tile";
import { LiveBoard } from "@/components/floor/live-board";
import { KpiRing } from "@/components/floor/kpi-ring";
import { LiveClock, useTodayLabel } from "@/components/floor/live-clock";
import { SessionPill } from "@/components/floor/session-pill";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useSessionControls } from "@/components/session-bar";
import type { Floor, User } from "@/lib/api/types";
import { formatTaka } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import Link from "next/link";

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
  const session = useSessionControls(user.id, user.role === "owner" || user.role === "manager");
  const live = session.session && session.session !== "pending" ? session.session : null;

  const all = floor.areas.flatMap((area) => area.tables);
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

  const page = (clock: ReactNode, notice: ReactNode) => (
    <div className="[main:has(&)]:bg-[#f4f5f7]">
      <div className="mx-auto max-w-[1280px] space-y-5">
        {session.dialogs}
        <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight font-medium text-[#111827]">{t("title")}</h1>
              <p className="mt-0.5 truncate text-[13px] font-normal text-gray-500">
                {t("subtitle", { name: user.name, role: tRoles(user.role), when: today })}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
            {receipt && (
              <Button asChild variant="outline" className="h-11 shrink-0 rounded-lg border-[#e5e7eb] px-4 font-medium">
                <Link href={orderHref(receipt, "receipt")}>
                  <Icon name="printer" />
                  {t("printLast")}
                </Link>
              </Button>
            )}
            <div className="flex h-11 max-w-full min-w-0 items-stretch rounded-lg border border-[#e5e7eb] bg-white *:not-first:border-l *:not-first:border-[#e5e7eb]">
            {clock}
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
          </div>
        </header>

        {notice}
        {errorMessage && <Notice>{errorMessage}</Notice>}
        {session.soFarError && (
          <p role="alert" className="text-[13.5px] font-medium text-red-700">
            {tSession("reportFailed")}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <ActionTile primary icon="utensils" label={t("actions.dineIn")} hint={t("actions.dineInHint")} href="/tables" />
          <form action={openOrder} className="contents">
            <ActionTile type="submit" icon="bag" label={t("takeaway")} hint={t("actions.takeawayHint")} />
          </form>
          <ActionTile icon="receipt" label={t("actions.orders")} hint={t("actions.ordersHint", { n: openBills })} href="/orders" />
          <ActionTile icon="swap" label={t("actions.cash")} hint={t("actions.cashHint")} disabled={!live} onClick={session.openCash} />
          <ActionTile icon="chart" label={t("actions.report")} hint={t("actions.reportHint")} disabled={!live} onClick={() => void session.showSoFar()} />
          <ActionTile icon="calendarDays" label={t("actions.reservations")} hint={t("actions.reservationsHint", { n: reservations.length })} href="/reservations" />
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiRing label={t("stats.busy")} value={`${busy.length}/${all.length}`} />
          <KpiRing label={t("stats.seats")} value={`${seatsUsed}/${seatsAll}`} />
          <KpiRing label={t("stats.open")} value={formatTaka(openTaka)} />
          <KpiRing label={t("stats.booked")} value={String(bookedSeats)} />
        </div>

        <LiveBoard floor={floor} />
      </div>
    </div>
  );

  if (!timeZone) return page(null, null);
  return (
    <AttendanceBar
      isStaff={user.role !== "owner"}
      canGiveAdvance={user.role === "owner" || user.role === "manager"}
      timeZone={timeZone}
      render={({ clock, notice }) => page(clock, notice)}
    />
  );
}
