/** A KPI card: the label and the big figure. */
export function KpiRing({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] px-5 py-[18px]">
      <p className="text-[13.5px] leading-snug font-normal text-[#6b7280]">{label}</p>
      <p className="mt-1 text-[26px] leading-tight font-medium text-[#111827] tabular-nums">{value}</p>
    </div>
  );
}
