/** A 58px conic ring. The center is the percent or the count; the big figure sits beside it. */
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
    <div className="flex min-h-[92px] items-center gap-3 rounded-2xl border border-[#ececf0] bg-white px-4 py-3">
      <div
        aria-hidden
        className="grid size-[58px] shrink-0 place-items-center rounded-full"
        style={{ background: `conic-gradient(${color} ${turn}deg, #ececf0 0deg)` }}
      >
        <span className="grid size-11 place-items-center rounded-full bg-white text-[11px] font-bold text-zinc-800 tabular-nums">
          {center}
        </span>
      </div>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-zinc-500">{label}</p>
        <p className="truncate text-[22px] leading-tight font-extrabold tracking-tight text-zinc-950 tabular-nums sm:text-[26px]">
          {value}
        </p>
      </div>
    </div>
  );
}
