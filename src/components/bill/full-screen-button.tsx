"use client";

import { Maximize, Minimize } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/** Puts the till in the browser's full screen and back; the label follows Esc and other ways out too. */
export function FullScreenButton() {
  const t = useTranslations("bill");
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const Icon = full ? Minimize : Maximize;
  return (
    <button
      type="button"
      onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined)}
      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-[13px] text-[#111827] transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-orange-500/25"
    >
      <Icon className="size-4" aria-hidden />
      {full ? t("exitFullScreen") : t("fullScreen")}
    </button>
  );
}
