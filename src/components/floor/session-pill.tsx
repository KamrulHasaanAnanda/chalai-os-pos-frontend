"use client";

import { Button } from "@/components/ui/button";
import { clockTime, type WorkSession } from "@/lib/work-session";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

/** Light live-session chip, or the existing start form when the shift has not begun. */
export function SessionPill({
  session,
  duration,
  minutes,
  onEnd,
  starting,
  startError,
  opening,
  onOpening,
  openingInvalid,
  onStart,
}: {
  session: WorkSession | null | "pending";
  duration: (minutes: number) => string;
  minutes: number;
  onEnd: () => void;
  starting: boolean;
  startError: boolean;
  opening: string;
  onOpening: (value: string) => void;
  openingInvalid: boolean;
  onStart: () => void;
}) {
  const t = useTranslations("session");
  if (session === "pending") {
    return <div className="h-[52px] w-full max-w-[360px] animate-pulse rounded-lg bg-gray-200" aria-hidden />;
  }
  if (!session) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onStart();
        }}
        className="flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(17,24,39,.05)]"
      >
        <p className="min-w-0 text-[13px] font-medium text-[#111827]">{t("closed")}</p>
        <label className="sr-only" htmlFor="floor-opening-cash">
          {t("openingLabel")}
        </label>
        <input
          id="floor-opening-cash"
          inputMode="decimal"
          autoComplete="off"
          value={opening}
          onChange={(event) => onOpening(event.target.value)}
          placeholder={t("openingPlaceholder")}
          aria-invalid={openingInvalid || undefined}
          className="h-11 w-36 rounded-md bg-white px-3 text-[14px] tabular-nums ring-1 ring-zinc-200 outline-none focus:ring-2 focus:ring-slate-400"
        />
        <Button type="submit" disabled={starting || openingInvalid} className="h-11 rounded-md bg-[#111827] px-4 font-medium text-white hover:bg-[#374151]">
          {t("start")}
        </Button>
        {startError && (
          <p role="alert" className="w-full text-[12.5px] text-red-700">
            {t("startFailed")}
          </p>
        )}
      </form>
    );
  }
  return (
    <div className="flex h-[52px] max-w-full items-center gap-3 rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] px-4 text-[#111827]">
      <span className="relative flex size-2.5 shrink-0">
        <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] leading-tight font-medium text-[#111827]">{t("liveSince", { time: clockTime(session.startedAt) })}</span>
        <span className="block truncate text-[12px] leading-tight font-normal text-[#6b7280]">
          {t("openDetail", { duration: duration(minutes), name: session.by })}
        </span>
      </span>
      <button
        type="button"
        onClick={onEnd}
        className={cn(
          "h-11 shrink-0 rounded-md bg-red-50 px-3 text-[13px] font-medium text-red-600",
          "hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:outline-none",
        )}
      >
        {t("endShort")}
      </button>
    </div>
  );
}
