import { cn } from "@/lib/utils";

/** The pill that holds a group of toggles on the Tables toolbar. */
export const SEGMENTED = "flex max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-[#f4f4f6] p-[3px]";

/** One item in it. `dark` is the busy/free filter's active look. */
export function segmentItem(active: boolean, dark = false) {
  return cn(
    "flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-[11px] text-[13px] font-medium whitespace-nowrap tabular-nums transition-colors max-sm:min-h-11",
    "focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none",
    active
      ? dark
        ? "bg-[#0f1115] text-white"
        : "bg-white text-zinc-900 shadow-[0_1px_2px_rgba(15,17,21,.12)]"
      : "text-zinc-600 hover:text-zinc-900",
  );
}
