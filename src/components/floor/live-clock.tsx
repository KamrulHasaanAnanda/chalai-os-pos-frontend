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
    <div className="flex h-[52px] min-w-[104px] shrink-0 flex-col justify-center rounded-2xl border border-[#ececf0] bg-white px-4 shadow-[0_1px_2px_rgba(16,16,20,.04)]">
      <p className="sr-only">{label}</p>
      <p className="text-[22px] leading-none font-semibold tracking-tight whitespace-nowrap text-zinc-950 tabular-nums">{time}</p>
      <p className="mt-0.5 text-[12px] leading-none font-normal text-zinc-500">{day}</p>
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
