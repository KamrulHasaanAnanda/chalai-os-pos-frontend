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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
        className="ml-auto inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-[11px] border border-[#ececef] bg-white px-3 text-[13.5px] font-semibold text-zinc-800 hover:border-[#e2531f] hover:bg-[#fff7f3] hover:text-[#e2531f] focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none disabled:opacity-50"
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
        "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 text-left focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none enabled:hover:bg-zinc-50 disabled:cursor-default",
        wide && "w-full basis-full flex-none",
      )}
    >
      <span className="shrink-0 rounded-[10px] bg-[#f6f6f8] px-2.5 py-2 text-[14px] font-semibold text-zinc-900 tabular-nums">{time(r.startsAt)}</span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-zinc-950 capitalize">{r.name}</span>
        <span className="block text-[13px] text-zinc-500 tabular-nums">
          {r.partySize} · {r.phone}
        </span>
      </span>
    </button>
  );

  const navBtn =
    "inline-flex h-9 items-center justify-center rounded-[10px] border border-[#ececef] bg-white px-3 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none";

  return (
    <>
    <div className="-mx-4 -mt-6 min-h-full bg-[#f7f7f8] px-4 pt-6 pb-28 sm:-mx-6 sm:px-6 md:pb-10 lg:-mx-8 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-[750] tracking-[-0.025em] text-zinc-950">{t("title")}</h1>
          <p className="mt-1 text-[14px] text-zinc-500">{canManage ? t("lead") : t("leadReadOnly")}</p>
        </div>
        {canManage && (
          <Button onClick={() => setEditing("new")} className="shrink-0 rounded-xl">
            <Icon name="plus" className="size-4" />
            {t("add")}
          </Button>
        )}
      </header>

      <section className="mt-5 rounded-[20px] border border-[#ececef] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[16px] font-semibold text-zinc-950">{monthYear}</p>
          <div className="flex items-center gap-1.5">
            <Link href={href(shiftDay(date, -7))} aria-label={t("prevWeek")} className={cn(navBtn, "w-9 px-0 text-[16px]")}>
              ‹
            </Link>
            <Link href={href(today)} className={navBtn}>
              {t("today")}
            </Link>
            <Link href={href(shiftDay(date, 7))} aria-label={t("nextWeek")} className={cn(navBtn, "w-9 px-0 text-[16px]")}>
              ›
            </Link>
          </div>
        </div>
        <nav aria-label={t("weekLabel")} className="mt-3 grid grid-cols-7 gap-2">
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
                  "flex min-h-11 flex-col items-center rounded-[14px] border border-transparent py-2.5 focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none",
                  selected
                    ? "bg-gradient-to-b from-[#ff7a3d] to-[#e2531f] text-white shadow-[0_10px_20px_-10px_rgba(226,83,31,0.7)]"
                    : "bg-[#f7f7f8] hover:border-[#ececef] hover:bg-white hover:shadow-sm",
                )}
              >
                <span className={cn("text-[11.5px] tracking-wide uppercase", selected ? "text-white/80" : "text-zinc-500")}>
                  {weekdayLabel(d)}
                </span>
                <span className={cn("text-[20px] leading-tight font-semibold tabular-nums", past && !selected && "text-zinc-400")}>
                  {dayNumber(d)}
                </span>
                {isToday && <span aria-hidden className={cn("mt-1 size-[5px] rounded-full", selected ? "bg-white" : "bg-[#e2531f]")} />}
                {selected && active.length > 0 && (
                  <span className={cn("mt-1 rounded-full px-1.5 text-[10px] font-bold tabular-nums", selected ? "bg-white/20 text-white" : "bg-[#fff1ea] text-orange-700")}>
                    {active.length}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#f1f1f3] pt-3.5">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-zinc-950">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#e2531f] ring-[3px] ring-[#e2531f]/15" />
            {dayName}
          </p>
          <p className="rounded-full bg-zinc-100 px-3 py-1 text-[13px] font-medium text-zinc-700 tabular-nums">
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
        <section className="overflow-hidden rounded-[20px] border border-[#ececef] bg-white shadow-xs">
          <header className="flex items-center justify-between gap-2 border-b border-[#f1f1f3] px-4 py-3.5">
            <h2 className="text-[15px] font-semibold text-zinc-950">{t("booked")}</h2>
            <span className="rounded-full bg-[#fff1ea] px-2 py-0.5 text-[12px] font-semibold text-orange-700 tabular-nums">{booked.length}</span>
          </header>
          {booked.length === 0 ? (
            <p className="px-4 py-7 text-center text-[12.5px] text-zinc-500">{t("noneBooked")}</p>
          ) : (
            <ul className="divide-y divide-[#f1f1f3]">
              {booked.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
                  {openBooking(r)}
                  {r.tableLabel && (
                    <span className="shrink-0 rounded-lg bg-[#e2531f] px-2.5 py-1 text-[13px] font-bold text-white">{r.tableLabel}</span>
                  )}
                  {seatButton(r)}
                </li>
              ))}
            </ul>
          )}
          {others.length > 0 && (
            <>
              <h3 className="border-y border-[#f1f1f3] bg-[#fafafa] px-4 py-2 text-[12.5px] font-semibold text-zinc-500">{t("others")}</h3>
              <ul className="divide-y divide-[#f1f1f3]">
                {others.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-zinc-500">
                    {openBooking(r)}
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold ring-1 ring-inset", STATUS_TONE[r.status])}>
                      {t(`status.${r.status}`)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="overflow-hidden rounded-[20px] border border-[#ececef] bg-white shadow-xs">
          <header className="flex items-center justify-between gap-2 border-b border-[#f1f1f3] px-4 py-3.5">
            <h2 className="text-[15px] font-semibold text-zinc-950">{t("waitlist")}</h2>
            <span className="rounded-full bg-[#fff1ea] px-2 py-0.5 text-[12px] font-semibold text-orange-700 tabular-nums">{waiting.length}</span>
          </header>
          {waiting.length === 0 ? (
            <p className="px-4 py-7 text-center text-[12.5px] text-zinc-500">{t("noneWaiting")}</p>
          ) : (
            <ul className="divide-y divide-[#f1f1f3]">
              {waiting.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 px-3 py-3">
                  {openBooking(r, true)}
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-800 ring-1 ring-amber-200">
                      {t("noTable")}
                    </span>
                    {seatButton(r)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-[#f1f1f3] bg-[#fafafa] px-4 py-2.5 text-[12.5px] text-zinc-500">{t("waitlistLead")}</p>
        </section>
      </div>
      </div>
    </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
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
  const field = "h-12 w-full rounded-lg border border-input bg-white px-3 text-[15px] outline-none focus:border-zinc-500";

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
      <label className="grid gap-1.5 text-[13.5px] font-medium">
        {t("name")}
        <input required maxLength={80} autoFocus value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </label>
      <label className="grid gap-1.5 text-[13.5px] font-medium">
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
      <div className="grid grid-cols-[auto_1fr] gap-3">
        <div className="grid gap-1.5 text-[13.5px] font-medium">
          <span id="res-party">{t("party")}</span>
          <div role="group" aria-labelledby="res-party" className="flex h-12 items-center rounded-lg border border-input bg-white">
            <button
              type="button"
              aria-label={t("fewer")}
              disabled={party <= 1}
              onClick={() => setParty((n) => Math.max(1, n - 1))}
              className="flex size-12 items-center justify-center rounded-l-lg hover:bg-muted disabled:opacity-40"
            >
              <Icon name="minus" className="size-4" />
            </button>
            <span className="w-8 text-center text-[16px] font-bold tabular-nums" aria-live="polite">
              {party}
            </span>
            <button
              type="button"
              aria-label={t("more")}
              disabled={party >= 50}
              onClick={() => setParty((n) => Math.min(50, n + 1))}
              className="flex size-12 items-center justify-center rounded-r-lg hover:bg-muted disabled:opacity-40"
            >
              <Icon name="plus" className="size-4" />
            </button>
          </div>
        </div>
        <label className="grid min-w-0 gap-1.5 text-[13.5px] font-medium">
          {t("time")}
          <input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} className={field} />
        </label>
      </div>
      <label className="grid gap-1.5 text-[13.5px] font-medium">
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
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[13.5px] text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" disabled={saving || pending} className="w-full font-semibold">
        {saving ? t("saving") : t("save")}
      </Button>
      {initial && (
        <div className="grid grid-cols-3 gap-2 border-t pt-4">
          <Button type="button" variant="success" size="sm" disabled={pending || saving} onClick={() => onStatus("seated")}>
            {t("seat")}
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={pending || saving} onClick={() => onStatus("no_show")}>
            {t("noShow")}
          </Button>
          <Button type="button" variant="destructive" size="sm" disabled={pending || saving} onClick={() => onStatus("cancelled")}>
            {t("cancel")}
          </Button>
        </div>
      )}
    </form>
  );
}
