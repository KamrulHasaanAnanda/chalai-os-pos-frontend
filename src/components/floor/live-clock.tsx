"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

/** Time and weekday, refreshed every 15 seconds. */
export function LiveClock({ timeZone, label }: { timeZone: string; label: string }) {
  const locale = useLocale();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const time = new Intl.DateTimeFormat(tag, {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);
  const day = new Intl.DateTimeFormat(tag, { timeZone, weekday: "long" }).format(now);
  return (
    <div className="flex shrink-0 flex-row items-center gap-1.5 rounded-r-[7px] px-3.5">
      <p className="sr-only">{label}</p>
      <p className="text-[13.5px] font-medium whitespace-nowrap text-[#111827] tabular-nums">{time}</p>
      <p className="text-[13.5px] font-normal whitespace-nowrap text-gray-500 max-sm:hidden">{day}</p>
    </div>
  );
}

/** "{weekday, date}" for the header subtitle. */
export function useTodayLabel(timeZone: string) {
  const locale = useLocale();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  return new Intl.DateTimeFormat(tag, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(now);
}
