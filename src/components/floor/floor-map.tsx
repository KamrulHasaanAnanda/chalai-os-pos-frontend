"use client";

import { TableTile } from "@/components/floor/table-tile";
import { Icon } from "@/components/icons";
import type { FloorTable, TableStatus } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";

export type FloorFilter = "all" | "free" | "busy" | "food_ready" | "bill_requested";

type Area = { id: string; name: string; tables: FloorTable[] };

const DOT: Record<FloorFilter, string> = {
  all: "bg-zinc-400",
  free: "bg-zinc-300 ring-1 ring-zinc-400",
  busy: "bg-[#e2531f]",
  food_ready: "bg-emerald-500",
  bill_requested: "bg-blue-500",
};

function matches(table: FloorTable, filter: FloorFilter) {
  if (filter === "all") return true;
  if (filter === "free") return table.status === "free";
  if (filter === "busy") return table.status !== "free";
  return table.status === (filter as TableStatus);
}

/** Every table, filterable. Areas stay grouped when the floor has more than one. */
export function FloorMap({
  areas,
  filter,
  onFilter,
}: {
  areas: Area[];
  filter: FloorFilter;
  onFilter: (filter: FloorFilter) => void;
}) {
  const t = useTranslations("floor");
  const active = filter;
  const all = areas.flatMap((area) => area.tables);
  const count = (key: FloorFilter) => all.filter((table) => matches(table, key)).length;
  const chips: { key: FloorFilter; label: string }[] = [
    { key: "all", label: t("filters.all") },
    { key: "free", label: t("filters.free") },
    { key: "busy", label: t("filters.busy") },
    { key: "food_ready", label: t("filters.foodReady") },
    { key: "bill_requested", label: t("filters.billAsked") },
  ];
  const groups = areas
    .map((area) => ({ ...area, tables: area.tables.filter((table) => matches(table, active)) }))
    .filter((area) => area.tables.length > 0);

  return (
    <section id="floor-map" aria-labelledby="floor-map-title" className="rounded-2xl border border-[#ececf0] bg-white p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="floor-map-title" className="text-[18px] font-extrabold tracking-tight text-zinc-950">
          {t("mapTitle")}
        </h2>
        <Link
          href="/tables"
          className="inline-flex h-11 items-center gap-1 rounded-lg px-2 text-[14px] font-semibold text-[#e2531f] focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none"
        >
          {t("allTables")}
          <Icon name="arrow" className="size-4" />
        </Link>
      </header>
      <div role="group" aria-label={t("filters.label")} className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {chips.map((chip) => {
          const on = active === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={on}
              onClick={() => onFilter(chip.key)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-[#e2531f] focus-visible:outline-none",
                on ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
              )}
            >
              <span aria-hidden className={cn("size-2 rounded-full", on ? "bg-white" : DOT[chip.key])} />
              {chip.label}
              <span className={cn("tabular-nums", on ? "text-white/80" : "text-zinc-500")}>{count(chip.key)}</span>
            </button>
          );
        })}
      </div>
      {groups.length === 0 ? (
        <p className="py-10 text-center text-[14px] text-zinc-500">{all.length === 0 ? t("noTables") : t("mapEmpty")}</p>
      ) : (
        <div className="mt-4 space-y-4">
          {groups.map((area) => (
            <div key={area.id}>
              {areas.length > 1 && (
                <h3 className="mb-2 text-[12px] font-bold tracking-wide text-zinc-500 uppercase">{area.name}</h3>
              )}
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(66px,1fr))] gap-2">
                {area.tables.map((table) => (
                  <li key={table.id}>
                    <TableTile table={table} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
