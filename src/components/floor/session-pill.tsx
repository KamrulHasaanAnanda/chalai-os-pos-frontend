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
    return <div className="h-[52px] w-full max-w-[360px] animate-pulse rounded-2xl bg-zinc-200" aria-hidden />;
  }
  if (!session) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onStart();
        }}
        className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl bg-amber-50 px-3 py-2 ring-1 ring-amber-200"
      >
        <p className="min-w-0 text-[13px] font-semibold text-zinc-800">{t("closed")}</p>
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
          className="h-11 w-36 rounded-xl bg-white px-3 text-[14px] tabular-nums ring-1 ring-zinc-200 outline-none focus:ring-2 focus:ring-[#e2531f]"
        />
        <Button type="submit" disabled={starting || openingInvalid} className="h-11 rounded-xl px-4 font-semibold">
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
    <div className="flex h-[52px] max-w-full items-center gap-3 rounded-2xl border border-[#ececf0] bg-white px-4 text-zinc-900 shadow-[0_1px_2px_rgba(16,16,20,.04)]">
      <span className="relative flex size-2.5 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
        <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] leading-tight font-[550] text-zinc-900">{t("liveSince", { time: clockTime(session.startedAt) })}</span>
        <span className="block truncate text-[12px] leading-tight font-normal text-zinc-500">
          {t("openDetail", { duration: duration(minutes), name: session.by })}
        </span>
      </span>
      <button
        type="button"
        onClick={onEnd}
        className={cn(
          "h-11 shrink-0 rounded-xl bg-red-50 px-3 text-[13px] font-[550] text-red-600",
          "hover:bg-red-100 focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:outline-none",
        )}
      >
        {t("endShort")}
      </button>
    </div>
  );
}
