"use client";

import { useTranslations } from "next-intl";
import { useTablesCardsPrefs } from "@/components/tables/tables-cards-context";
import { type TableDensity, type TableSort } from "@/lib/table-card-config";
import { SEGMENTED, segmentItem } from "@/components/tables/segmented";

export function TablesToolbarControls() {
  const t = useTranslations("floor.tableCard");
  const { density, sort, setDensity, setSort } = useTablesCardsPrefs();

  const pickDensity = (next: TableDensity) => setDensity(next);
  const pickSort = (next: TableSort) => setSort(next);

  return (
  <>
      <nav
        aria-label={t("densityLabel")}
        className={SEGMENTED}
      >
        {(
          [
            ["compact", t("density.compact")],
            ["comfortable", t("density.comfortable")],
            ["large", t("density.large")],
          ] as const
        ).map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={density === value}
            className={segmentItem(density === value)}
            onClick={() => pickDensity(value)}
          >
            {text}
          </button>
        ))}
      </nav>
      <nav
        aria-label={t("sortLabel")}
        className={SEGMENTED}
      >
        {(
          [
            ["busy", t("sort.busy")],
            ["label", t("sort.label")],
          ] as const
        ).map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={sort === value}
            className={segmentItem(sort === value)}
            onClick={() => pickSort(value)}
          >
            {text}
          </button>
        ))}
      </nav>
    </>
  );
}