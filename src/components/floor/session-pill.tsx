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
    return <div className="w-56 animate-pulse bg-gray-100" aria-hidden />;
  }
  if (!session) {
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onStart();
        }}
        className="relative flex items-center gap-2 px-3.5"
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
          className="h-8 w-32 rounded-md bg-white px-2.5 text-[13px] tabular-nums ring-1 ring-[#e5e7eb] outline-none focus:ring-2 focus:ring-slate-400"
        />
        <Button type="submit" disabled={starting || openingInvalid} className="h-8 rounded-md bg-[#111827] px-3 text-[13px] font-medium text-white shadow-none hover:bg-[#374151]">
          {t("start")}
        </Button>
        {startError && (
          <p role="alert" className="absolute top-full left-3.5 z-10 mt-1 text-[12.5px] whitespace-nowrap text-red-700">
            {t("startFailed")}
          </p>
        )}
      </form>
    );
  }
  return (
    <div className="flex max-w-full min-w-0 items-center gap-2.5 pr-1.5 pl-3.5 text-[#111827]">
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-emerald-500" />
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
          "h-[30px] shrink-0 rounded-md bg-transparent px-2.5 text-[13px] font-normal text-red-700",
          "hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:outline-none",
        )}
      >
        {t("endShort")}
      </button>
    </div>
  );
}
