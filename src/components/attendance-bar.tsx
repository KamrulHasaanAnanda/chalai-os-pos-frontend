"use client";
// Clock in / out on the restaurant's POS (attendance-and-payroll spec). The signed-in person clocks with one tap;
// anyone else (a cook, a cleaner) types their own mobile and PIN. Owners and managers also give salary advances
// from the drawer here.

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { advanceStaffAction, clockAction, giveAdvanceAction, myAttendance } from "@/actions/attendance";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ClockState } from "@/lib/api/types";
import { formatTime } from "@/lib/format";

export function AttendanceBar({
  isStaff,
  canGiveAdvance,
  timeZone,
  render,
}: {
  isStaff: boolean;
  canGiveAdvance: boolean;
  timeZone: string;
  /** Floor header: the clock-in button (with its popover), plus the older banner and staff card, with the same dialogs. */
  render?: (slots: { banner: ReactNode; staff: ReactNode; clock: ReactNode; notice: ReactNode }) => ReactNode;
}) {
  const t = useTranslations("attendance");
  const [state, setState] = useState<ClockState | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [other, setOther] = useState(false);
  const [advance, setAdvance] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    if (!isStaff) return;
    let live = true;
    void myAttendance().then((r) => live && r.ok && setState(r.data));
    return () => {
      live = false;
    };
  }, [isStaff]);

  const summary = (s: ClockState) =>
    s.clockedIn
      ? s.late
        ? t("inLate", { time: formatTime(s.since as string, timeZone), minutes: s.lateMinutes })
        : t("in", { time: formatTime(s.since as string, timeZone) })
      : s.firstInToday
        ? t("out", { hours: Math.floor(s.minutesToday / 60), minutes: s.minutesToday % 60 })
        : t("notIn");

  function clockSelf() {
    setError(null);
    start(async () => {
      const r = await clockAction();
      if (!r.ok) return setError(t("failed"));
      setState(r.data);
    });
  }

  const banner =
    isStaff && state && !state.clockedIn ? (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] px-4 py-3">
        <p className="min-w-0 flex-1 text-[14px] font-medium text-[#111827]">{t("notInBanner")}</p>
        <Button size="sm" disabled={pending} onClick={clockSelf} className="h-11 rounded-md px-4 text-[14px] font-medium bg-[#111827] text-white hover:bg-[#374151]">
          <Icon name="clockIn" />
          {t("clockIn")}
        </Button>
      </div>
    ) : null;

  const staff = (
    <section aria-labelledby="floor-staff-title" className="rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-4">
      <h2 id="floor-staff-title" className="text-[15px] font-medium text-[#111827]">
        {t("staffTitle")}
      </h2>
      {isStaff && state?.clockedIn && (
        <p className="mt-1 text-[13px] text-[#6b7280]" role="status">
          {summary(state)}
        </p>
      )}
      {!isStaff && !flash && <p className="mt-1 text-[13px] text-[#6b7280]">{t("ownerHint")}</p>}
      {(flash || error) && (
        <p className={`mt-1 text-[13px] font-medium ${error ? "text-red-700" : "text-emerald-700"}`} role={error ? "alert" : "status"}>
          {error ?? flash}
        </p>
      )}
      <div className="mt-3 grid gap-2">
        {isStaff && state?.clockedIn && (
          <Button type="button" variant="outline" disabled={pending} onClick={clockSelf} className="h-11 w-full justify-start rounded-md border-[#e5e7eb] bg-white text-[14px] font-medium">
            <Icon name="clockIn" />
            {t("clockOut")}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={() => setOther(true)} className="h-11 w-full justify-start rounded-md border-[#e5e7eb] bg-white text-[14px] font-medium">
          <Icon name="user" />
          {t("someoneElse")}
        </Button>
        {canGiveAdvance && (
          <Button type="button" variant="outline" onClick={() => setAdvance(true)} className="h-11 w-full justify-start rounded-md border-[#e5e7eb] bg-white text-[14px] font-medium">
            <Icon name="wallet" />
            {t("advance")}
          </Button>
        )}
      </div>
    </section>
  );

  const dialogs = (
    <>
      <OtherDialog
        open={other}
        onClose={(message) => {
          setOther(false);
          if (message) setFlash(message);
        }}
        summary={summary}
      />
      {canGiveAdvance && (
        <AdvanceDialog
          open={advance}
          onClose={(message) => {
            setAdvance(false);
            if (message) setFlash(message);
          }}
        />
      )}
    </>
  );

  const clock = (
    <ClockButton
      isStaff={isStaff}
      state={state}
      pending={pending}
      sinceLabel={state?.clockedIn ? formatTime(state.since as string, timeZone) : null}
      onClock={clockSelf}
      onOther={() => setOther(true)}
      onAdvance={canGiveAdvance ? () => setAdvance(true) : undefined}
    />
  );
  const notice =
    error || flash ? (
      <p className={`text-[13px] font-medium ${error ? "text-red-700" : "text-emerald-700"}`} role={error ? "alert" : "status"}>
        {error ?? flash}
      </p>
    ) : null;

  if (render) return <>{render({ banner, staff, clock, notice })}{dialogs}</>;

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-gradient-to-r from-orange-50/80 via-white to-white px-4 py-3 shadow-xs ring-1 ring-orange-100 sm:px-5">
      {isStaff && (
        <>
          <span className="mr-auto text-[14.5px] font-semibold" role="status">
            {state ? summary(state) : "…"}
          </span>
          <Button size="sm" variant={state?.clockedIn ? "outline" : "default"} disabled={pending || !state} onClick={clockSelf} className="h-11 rounded-xl px-5 text-[14px] font-medium [&_svg]:size-[18px]">
            <Icon name="clockIn" />
            {state?.clockedIn ? t("clockOut") : t("clockIn")}
          </Button>
        </>
      )}
      {!isStaff && flash && <span className="mr-auto text-[14px] font-medium text-emerald-700">{flash}</span>}
      {!isStaff && !flash && <span className="mr-auto text-[14px] text-muted-foreground">{t("ownerHint")}</span>}
      <Button size="sm" variant="outline" className="h-11 rounded-xl px-4 text-[14px] font-medium [&_svg]:size-[18px]" onClick={() => setOther(true)}>
        <Icon name="user" />
        {t("someoneElse")}
      </Button>
      {canGiveAdvance && (
        <Button size="sm" variant="outline" className="h-11 rounded-xl px-4 text-[14px] font-medium [&_svg]:size-[18px]" onClick={() => setAdvance(true)}>
          <Icon name="wallet" />
          {t("advance")}
        </Button>
      )}
      {error && (
        <p role="alert" className="w-full text-[13px] text-red-600">
          {error}
        </p>
      )}
      {isStaff && flash && <p className="w-full text-[13px] font-medium text-emerald-700">{flash}</p>}
      {dialogs}
    </div>
  );
}

function OtherDialog({ open, onClose, summary }: { open: boolean; onClose: (message?: string) => void; summary: (s: ClockState) => string }) {
  const t = useTranslations("attendance");
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setError(null);
    start(async () => {
      const r = await clockAction({ mobile: mobile.trim(), pin: pin.trim() });
      if (!r.ok) return setError(r.error === "wrong_pin" ? t("wrongPin") : t("failed"));
      setMobile("");
      setPin("");
      onClose(`${r.data.name}: ${summary(r.data)}`);
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-medium">{t("otherTitle")}</DialogTitle>
          <DialogDescription className="text-[14.5px]">{t("otherBody")}</DialogDescription>
        </DialogHeader>
        <form
          id="clock-other"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="grid gap-3"
        >
          <label className="grid gap-1.5 text-[14px] font-medium">
            {t("mobile")}
            <Input inputMode="tel" autoComplete="off" value={mobile} onChange={(e) => setMobile(e.target.value)} className="h-11 text-[16px]" />
          </label>
          <label className="grid gap-1.5 text-[14px] font-medium">
            {t("pin")}
            <Input type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} className="h-11 text-[16px] tracking-widest" />
          </label>
          <p className="min-h-5 text-[13px] text-red-600" role={error ? "alert" : undefined}>
            {error}
          </p>
        </form>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => onClose()} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="clock-other" size="lg" disabled={pending || mobile.trim().length < 11 || pin.trim().length !== 4}>
            {t("clock")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AdvanceDialog({ open, onClose }: { open: boolean; onClose: (message?: string) => void }) {
  const t = useTranslations("attendance");
  const [people, setPeople] = useState<{ id: string; name: string }[] | null>(null);
  const [staffId, setStaffId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const value = Number(amount.trim());

  useEffect(() => {
    if (!open || people) return;
    let live = true;
    void advanceStaffAction().then((r) => {
      if (!live) return;
      if (r.ok) {
        setPeople(r.data);
        setStaffId(r.data[0]?.id ?? "");
      } else setError(t("failed"));
    });
    return () => {
      live = false;
    };
  }, [open, people, t]);

  function submit() {
    setError(null);
    start(async () => {
      const r = await giveAdvanceAction(staffId, value, note.trim());
      if (!r.ok) {
        return setError(
          r.error === "no_open_shift" ? t("noShift") : r.error === "payroll_paid" ? t("monthPaid") : r.error === "bad_amount" ? t("badAmount") : t("failed"),
        );
      }
      const name = people?.find((p) => p.id === staffId)?.name ?? "";
      setAmount("");
      setNote("");
      onClose(t("advanceDone", { name, amount: value }));
    });
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-medium">{t("advanceTitle")}</DialogTitle>
          <DialogDescription className="text-[14.5px]">{t("advanceBody")}</DialogDescription>
        </DialogHeader>
        <form
          id="advance-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="grid gap-3"
        >
          <label className="grid gap-1.5 text-[14px] font-medium">
            {t("who")}
            <select value={staffId} onChange={(e) => setStaffId(e.target.value)} className="h-11 rounded-lg bg-background px-3 text-[15px] ring-1 ring-input">
              {(people ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-[14px] font-medium">
            {t("amount")}
            <Input inputMode="numeric" autoComplete="off" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-11 text-[16px] tabular-nums" />
          </label>
          <label className="grid gap-1.5 text-[14px] font-medium">
            {t("note")}
            <Input maxLength={120} autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} className="h-11 text-[15px]" />
          </label>
          <p className="min-h-5 text-[13px] text-red-600" role={error ? "alert" : undefined}>
            {error}
          </p>
        </form>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => onClose()} disabled={pending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="advance-form" size="lg" disabled={pending || !staffId || !(value >= 1)}>
            {t("giveAdvance")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The header's clock-in icon button. One tap clocks in; once clocked in it opens a small menu instead. */
function ClockButton({
  isStaff,
  state,
  pending,
  sinceLabel,
  onClock,
  onOther,
  onAdvance,
}: {
  isStaff: boolean;
  state: ClockState | null;
  pending: boolean;
  sinceLabel: string | null;
  onClock: () => void;
  onOther: () => void;
  onAdvance?: () => void;
}) {
  const t = useTranslations("attendance");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const clockedIn = isStaff && Boolean(state?.clockedIn);
  const needsClockIn = isStaff && state !== null && !state.clockedIn;
  const label = clockedIn ? t("in", { time: sinceLabel ?? "" }) : t("clockIn");
  const item =
    "flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-[14px] font-medium text-[#111827] hover:bg-neutral-50 focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none disabled:opacity-50";

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup={clockedIn || !isStaff ? "menu" : undefined}
        aria-expanded={clockedIn || !isStaff ? open : undefined}
        disabled={isStaff && (state === null || pending)}
        onClick={(e) => {
          e.stopPropagation();
          if (needsClockIn) onClock();
          else setOpen((v) => !v);
        }}
        className="relative flex size-[52px] items-center justify-center rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] transition-colors duration-150 hover:border-slate-300 hover:bg-neutral-50 focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none active:scale-[.98] disabled:opacity-60"
      >
        <Icon name="timer" className={`size-6 ${clockedIn ? "text-green-600" : needsClockIn ? "text-amber-600" : "text-gray-600"}`} />
        {needsClockIn && <span aria-hidden className="absolute top-1.5 right-1.5 size-2 rounded-full bg-amber-500 ring-2 ring-white" />}
      </button>
      {open && (
        <div role="menu" className="absolute top-14 right-0 z-30 w-60 rounded-lg border border-[#e5e7eb] bg-white p-1.5 shadow-[0_16px_30px_-12px_rgba(17,24,39,.25)]">
          {clockedIn && state && (
            <p className="px-3 pt-1.5 pb-1 text-[12.5px] text-zinc-500" role="status">
              {state.late ? t("inLate", { time: sinceLabel ?? "", minutes: state.lateMinutes }) : t("in", { time: sinceLabel ?? "" })}
            </p>
          )}
          {clockedIn && (
            <button type="button" role="menuitem" disabled={pending} onClick={() => { setOpen(false); onClock(); }} className={item}>
              <Icon name="clockIn" className="size-4" />
              {t("clockOut")}
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOther(); }} className={item}>
            <Icon name="user" className="size-4" />
            {t("someoneElse")}
          </button>
          {onAdvance && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onAdvance(); }} className={item}>
              <Icon name="wallet" className="size-4" />
              {t("advance")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
