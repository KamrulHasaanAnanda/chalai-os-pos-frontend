import type { CSSProperties } from "react";

/** A KPI card: a 64px conic ring beside the label and the big figure, with a coloured bar along the bottom. */
export function KpiRing({
  label,
  value,
  center,
  percent,
  color,
}: {
  label: string;
  value: string;
  center: string;
  percent: number;
  color: string;
}) {
  const turn = Math.max(0, Math.min(100, percent)) * 3.6;
  return (
    <div
      className="relative isolate flex min-h-32 min-w-0 items-center gap-[18px] overflow-hidden rounded-[22px] border border-[#ececf0] p-[22px] max-sm:flex-col max-sm:items-start max-sm:gap-3 max-sm:p-4 transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-20px_rgba(16,16,20,.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      style={{ "--c": color, background: "linear-gradient(135deg, color-mix(in srgb, var(--c) 6%, white), white 55%)" } as CSSProperties}
    >
      <span aria-hidden className="absolute inset-x-4 bottom-0 sm:inset-x-[22px] h-[3px] rounded-t-full bg-[var(--c)]" />
      <div
        aria-hidden
        className="grid size-16 shrink-0 place-items-center rounded-full"
        style={{ background: `conic-gradient(${color} ${turn}deg, #ececf0 0deg)` }}
      >
        <span className="grid size-[52px] place-items-center rounded-full bg-white text-[14px] font-semibold text-zinc-800 tabular-nums">{center}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug font-normal text-zinc-500">{label}</p>
        <p className="mt-0.5 text-[32px] leading-tight font-[650] tracking-[-.02em] text-zinc-950 tabular-nums">{value}</p>
      </div>
    </div>
  );
}
