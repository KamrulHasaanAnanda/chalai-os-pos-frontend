"use client";
// One day's bookings for this branch (reservations spec). Times are Asia/Dhaka. Everyone on the floor can read the
// list; `canManage` (owner, manager, or a cashier/waiter with the owner's grant) adds, edits, seats and cancels.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { saveReservationAction, setReservationStatusAction } from "@/actions/reservations";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Reservation, ReservationDay, ReservationStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Area = { id: string; name: string; tables: { id: string; label: string; seats: number }[] };

const TZ = "Asia/Dhaka";
const dhakaDate = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
/** "YYYY-MM-DDTHH:MM" in Dhaka, for a datetime-local input. */
const dhakaInput = (iso: string) => {
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${dhakaDate(d)}T${time}`;
};
/** A datetime-local value read as Dhaka time (UTC+6, no daylight saving). */
const fromDhakaInput = (value: string) => new Date(`${value}:00+06:00`).toISOString();
/** The calendar day `days` after a "YYYY-MM-DD" (noon, so it never slips a day). */
const shiftDay = (date: string, days: number) =>
  dhakaDate(new Date(new Date(`${date}T12:00:00+06:00`).getTime() + days * 86_400_000));
/** The next half hour from now, as a datetime-local value: a sensible default for a booking made today. */
const nextHalfHour = () => dhakaInput(new Date(Math.ceil(Date.now() / 1_800_000) * 1_800_000).toISOString());
/** Monday of the Dhaka week that contains `date`, then the seven days. */
const weekOf = (date: string) => {
  const short = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(new Date(`${date}T12:00:00+06:00`));
  const index = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(short);
  const monday = shiftDay(date, -(index < 0 ? 0 : index));
  return Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
};

const ERROR_CODES = ["table_taken", "too_many", "bad_phone", "bad_party", "in_the_past", "no_permission", "forbidden"] as const;
/** The message key for an API error code; anything unknown is the generic one. */
const errorKey = (code: string) =>
  (ERROR_CODES as readonly string[]).includes(code)
    ? (`errors.${code}` as `errors.${(typeof ERROR_CODES)[number]}`)
    : ("errors.other" as const);

const STATUS_TONE: Record<ReservationStatus, string> = {
  booked: "bg-sky-50 text-sky-800 ring-sky-200",
  seated: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  cancelled: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  no_show: "bg-red-50 text-red-700 ring-red-200",
};

export function ReservationsView({
  day,
  date,
  today,
  areas,
  canManage,
}: {
  day: ReservationDay;
  date: string;
  today: string;
  areas: Area[];
  canManage: boolean;
}) {
  const t = useTranslations("reservations");
  const locale = useLocale();
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const time = (iso: string) =>
    new Intl.DateTimeFormat(tag, { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
  const atNoon = (d: string) => new Date(`${d}T12:00:00+06:00`);
  const dayName = new Intl.DateTimeFormat(tag, { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(atNoon(date));
  const monthYear = new Intl.DateTimeFormat(tag, { timeZone: TZ, month: "long", year: "numeric" }).format(atNoon(date));
  const weekdayLabel = (d: string) => new Intl.DateTimeFormat(tag, { timeZone: TZ, weekday: "short" }).format(atNoon(d));
  const dayNumber = (d: string) => new Intl.DateTimeFormat(tag, { timeZone: TZ, day: "numeric" }).format(atNoon(d));
  const router = useRouter();
  const [editing, setEditing] = useState<Reservation | "new" | null>(null);
  const [pending, start] = useTransition();
  const [rowError, setRowError] = useState<string | null>(null);

  const rows = day.reservations;
  const booked = rows.filter((r) => r.status === "booked" && r.tableId);
  const waiting = rows.filter((r) => r.status === "booked" && !r.tableId);
  const others = rows.filter((r) => r.status !== "booked");
  const active = rows.filter((r) => r.status === "booked" || r.status === "seated");
  const guests = active.reduce((n, r) => n + r.partySize, 0);
  const href = (d: string) => (d === today ? "/reservations" : `/reservations?date=${d}`);
  const week = weekOf(date);

  function setStatus(r: Reservation, status: ReservationStatus) {
    setRowError(null);
    start(async () => {
      const result = await setReservationStatusAction(r.id, status);
      if (!result.ok) setRowError(t(errorKey(result.error)));
      else {
        setEditing(null);
        router.refresh();
      }
    });
  }

  const seatButton = (r: Reservation) =>
    canManage && r.status === "booked" ? (
      <button
        type="button"
        disabled={pending}
        onClick={() => setStatus(r, "seated")}
        className="ml-auto inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-[13.5px] font-medium text-[#111827] hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none disabled:opacity-50"
      >
        <Icon name="check" className="size-4" />
        {t("seat")}
      </button>
    ) : null;

  const openBooking = (r: Reservation, wide = false) => (
    <button
      type="button"
      disabled={!canManage || r.status !== "booked"}
      onClick={() => setEditing(r)}
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1 text-left focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none enabled:hover:bg-gray-50 disabled:cursor-default",
        wide && "w-full basis-full flex-none",
      )}
    >
      <span className="shrink-0 rounded-md bg-[#f4f5f7] px-2.5 py-2 text-[14px] font-medium text-[#111827] tabular-nums">{time(r.startsAt)}</span>
      <span className="min-w-0">
        <span className="block text-[15px] font-medium text-[#111827] capitalize">{r.name}</span>
        <span className="block text-[13px] text-zinc-500 tabular-nums">
          {r.partySize} · {r.phone}
        </span>
      </span>
    </button>
  );

  const navBtn =
    "inline-flex h-8 items-center justify-center rounded-md border border-[#e5e7eb] bg-white px-3 text-[13px] font-normal text-[#111827] hover:bg-gray-50 focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none";

  return (
    <>
    <div className="-mx-4 -mt-6 min-h-[calc(100dvh-56px)] bg-[#f4f5f7] px-4 pt-6 pb-28 sm:-mx-6 sm:px-6 md:pb-10 lg:-mx-8 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-medium tracking-tight text-[#111827]">{t("title")}</h1>
          <p className="mt-1 text-[13.5px] text-gray-500">{canManage ? t("lead") : t("leadReadOnly")}</p>
        </div>
        {canManage && (
          <Button onClick={() => setEditing("new")} className="h-10 shrink-0 rounded-lg bg-[#e2531f] text-[13.5px] font-medium shadow-none hover:bg-[#c94617]">
            <Icon name="plus" className="size-4" />
            {t("add")}
          </Button>
        )}
      </header>

      <section className="mt-5 rounded-lg border border-[#e5e7eb] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] font-medium text-[#111827]">{monthYear}</p>
          <div className="flex items-center gap-1.5">
            <Link href={href(shiftDay(date, -7))} aria-label={t("prevWeek")} className={cn(navBtn, "w-8 px-0 text-[16px]")}>
              ‹
            </Link>
            <Link href={href(today)} className={navBtn}>
              {t("today")}
            </Link>
            <Link href={href(shiftDay(date, 7))} aria-label={t("nextWeek")} className={cn(navBtn, "w-8 px-0 text-[16px]")}>
              ›
            </Link>
          </div>
        </div>
        <nav aria-label={t("weekLabel")} className="mt-3 grid grid-cols-7 gap-0 overflow-hidden rounded-lg border border-[#e5e7eb]">
          {week.map((d) => {
            const selected = d === date;
            const isToday = d === today;
            const past = d < today;
            return (
              <Link
                key={d}
                href={href(d)}
                aria-current={selected ? "date" : undefined}
                aria-label={new Intl.DateTimeFormat(tag, { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(atNoon(d))}
                className={cn(
                  "relative flex min-h-11 flex-col items-center rounded-none pt-2.5 pb-3 focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none focus-visible:ring-inset",
                  d !== week[0] && "border-l border-[#e5e7eb]",
                  selected ? "bg-[#111827]" : "bg-white hover:bg-gray-50",
                )}
              >
                <span className={cn("text-[12px] font-normal", selected ? "text-white/65" : "text-gray-500")}>
                  {weekdayLabel(d)}
                </span>
                <span
                  className={cn(
                    "text-[16px] leading-tight tabular-nums",
                    selected ? "font-medium text-white" : past ? "font-normal text-gray-400" : "font-medium text-[#111827]",
                  )}
                >
                  {dayNumber(d)}
                </span>
                {isToday && (
                  <span aria-hidden className="absolute bottom-[5px] left-1/2 size-1 -translate-x-1/2 rounded-full bg-[#e2531f]" />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0f0f2] pt-3.5">
          <p className="text-[13px] font-medium text-[#111827]">
            {dayName}
          </p>
          <p className="rounded-md bg-gray-100 px-2.5 py-1 text-[12.5px] font-normal text-gray-700 tabular-nums">
            {t("summary", { bookings: active.length, guests })}
          </p>
        </div>
      </section>

      {rowError && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[13.5px] text-red-700">
          {rowError}
        </p>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-white">
          <header className="flex items-center justify-between gap-2 border-b border-[#f0f0f2] px-4 py-3.5">
            <h2 className="text-[14px] font-medium text-[#111827]">{t("booked")}</h2>
            <span className="text-[12.5px] text-gray-500 tabular-nums">{booked.length}</span>
          </header>
          {booked.length === 0 ? (
            <p className="px-4 py-7 text-center text-[13px] text-gray-500">{t("noneBooked")}</p>
          ) : (
            <ul className="divide-y divide-[#f1f1f3]">
              {booked.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                  {openBooking(r)}
                  {r.tableLabel && (
                    <span className="shrink-0 rounded-md bg-[#e2531f] px-2.5 py-1 text-[13px] font-medium text-white">{r.tableLabel}</span>
                  )}
                  {seatButton(r)}
                </li>
              ))}
            </ul>
          )}
          {others.length > 0 && (
            <>
              <h3 className="border-y border-[#f0f0f2] bg-[#fafafa] px-4 py-2 text-[12.5px] font-medium text-gray-500">{t("others")}</h3>
              <ul className="divide-y divide-[#f1f1f3]">
                {others.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-zinc-500">
                    {openBooking(r)}
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset", STATUS_TONE[r.status])}>
                      {t(`status.${r.status}`)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-white">
          <header className="flex items-center justify-between gap-2 border-b border-[#f0f0f2] px-4 py-3.5">
            <h2 className="text-[14px] font-medium text-[#111827]">{t("waitlist")}</h2>
            <span className="text-[12.5px] text-gray-500 tabular-nums">{waiting.length}</span>
          </header>
          {waiting.length === 0 ? (
            <p className="px-4 py-7 text-center text-[13px] text-gray-500">{t("noneWaiting")}</p>
          ) : (
            <ul className="divide-y divide-[#f1f1f3]">
              {waiting.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-3">
                  {openBooking(r, true)}
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-medium text-amber-800 ring-1 ring-amber-200">
                      {t("noTable")}
                    </span>
                    {seatButton(r)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-[#f0f0f2] bg-[#fafafa] px-4 py-2.5 text-[13px] text-gray-500">{t("waitlistLead")}</p>
        </section>
      </div>
      </div>
    </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? t("newTitle") : t("editTitle")}</DialogTitle>
            <DialogDescription>{t("formLead")}</DialogDescription>
          </DialogHeader>
          {editing && (
            <ReservationForm
              key={editing === "new" ? "new" : editing.id}
              initial={editing === "new" ? null : editing}
              defaultWhen={date === today ? nextHalfHour() : `${date}T19:00`}
              areas={areas}
              pending={pending}
              onStatus={(status) => editing !== "new" && setStatus(editing, status)}
              onSaved={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ReservationForm({
  initial,
  defaultWhen,
  areas,
  pending,
  onStatus,
  onSaved,
}: {
  initial: Reservation | null;
  defaultWhen: string;
  areas: Area[];
  pending: boolean;
  onStatus: (status: ReservationStatus) => void;
  onSaved: () => void;
}) {
  const t = useTranslations("reservations");
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [party, setParty] = useState(initial?.partySize ?? 2);
  const [when, setWhen] = useState(initial ? dhakaInput(initial.startsAt) : defaultWhen);
  const [tableId, setTableId] = useState(initial?.tableId ?? "");
  const [saving, startSave] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const field = "w-full min-w-0 px-3";

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const startsAt = fromDhakaInput(when);
    startSave(async () => {
      const result = await saveReservationAction(initial?.id ?? null, {
        name: name.trim(),
        phone: phone.trim(),
        partySize: party,
        tableId: tableId || null,
        // Editing: send the time only when it changed, so an older booking can still be edited.
        ...((!initial || startsAt !== new Date(initial.startsAt).toISOString()) && { startsAt }),
      });
      if (result.ok) onSaved();
      else setError(t(errorKey(result.error)));
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1.5">
        {t("name")}
        <input required maxLength={80} autoFocus value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      <label className="grid gap-1.5">
        {t("phone")}
        <input
          required
          inputMode="tel"
          placeholder="01XXXXXXXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={cn(field, "tabular-nums")}
        />
      </label>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
        <div className="grid gap-1.5 text-[13px] font-medium text-[#111827]">
          <span id="res-party">{t("party")}</span>
          <div role="group" aria-labelledby="res-party" className="flex h-11 items-center rounded-lg bg-white shadow-[inset_0_0_0_1px_#d1d5db]">
            <button
              type="button"
              aria-label={t("fewer")}
              disabled={party <= 1}
              onClick={() => setParty((n) => Math.max(1, n - 1))}
              className="flex size-11 items-center justify-center rounded-l-lg hover:bg-gray-100 disabled:opacity-40"
            >
              <Icon name="minus" className="size-4" />
            </button>
            <span className="w-8 text-center text-[15px] font-medium tabular-nums" aria-live="polite">
              {party}
            </span>
            <button
              type="button"
              aria-label={t("more")}
              disabled={party >= 50}
              onClick={() => setParty((n) => Math.min(50, n + 1))}
              className="flex size-11 items-center justify-center rounded-r-lg hover:bg-gray-100 disabled:opacity-40"
            >
              <Icon name="plus" className="size-4" />
            </button>
          </div>
        </div>
        <label className="grid min-w-0 gap-1.5">
          {t("time")}
          <input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} className={field} />
        </label>
      </div>
      <label className="grid gap-1.5">
        {t("table")}
        <select value={tableId} onChange={(e) => setTableId(e.target.value)} className={field}>
          <option value="">{t("noTableOption")}</option>
          {areas.map((area) => (
            <optgroup key={area.id} label={area.name}>
              {area.tables.map((table) => (
                <option key={table.id} value={table.id} disabled={table.seats < party}>
                  {t("tableOption", { label: table.label, seats: table.seats })}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
          {error}
        </p>
      )}
      <DialogFooter>
        {initial && (
          <div className="grid grid-cols-3 gap-2">
            <Button type="button" variant="outline" size="dialog" className="px-2" disabled={pending || saving} onClick={() => onStatus("seated")}>
              {t("seat")}
            </Button>
            <Button type="button" variant="outline" size="dialog" className="px-2" disabled={pending || saving} onClick={() => onStatus("no_show")}>
              {t("noShow")}
            </Button>
            <Button type="button" variant="destructive" size="dialog" className="px-2" disabled={pending || saving} onClick={() => onStatus("cancelled")}>
              {t("cancel")}
            </Button>
          </div>
        )}
        <Button type="submit" size="dialog" disabled={saving || pending}>
          {saving ? t("saving") : t("save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
