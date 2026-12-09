"use client";
/* eslint-disable @next/next/no-img-element -- dish photos are absolute API URLs, already resized to WebP by the API */

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { setAvailability, setCategoryAvailability, setStock } from "@/actions/menu";
import { Icon } from "@/components/icons";
import type { MenuCategory, MenuItem } from "@/lib/api/types";
import { formatTaka } from "@/lib/format";
import { cn } from "@/lib/utils";

const LOW_STOCK = 3;

type Filter = "all" | "on" | "off" | "low";
/** Messages from the last action, by dish id (already translated on the server). */
export type MenuErrors = Record<string, { item?: string; stock?: string }>;

const isLow = (item: MenuItem) =>
  item.isAvailable && item.stockLeft != null && item.stockLeft <= LOW_STOCK;

function matches(item: MenuItem, q: string, filter: Filter) {
  if (q && !item.name.toLowerCase().includes(q)) return false;
  if (filter === "on") return item.isAvailable;
  if (filter === "off") return !item.isAvailable;
  if (filter === "low") return isLow(item);
  return true;
}

/** The menu: category sidebar, sticky toolbar (counts, search, filter) and the dish grid. */
export function MenuBoard({ menu, errors }: { menu: MenuCategory[]; errors: MenuErrors }) {
  const t = useTranslations("menu");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const needle = q.trim().toLowerCase();

  const items = useMemo(() => menu.flatMap((c) => c.items), [menu]);
  const offCount = items.filter((i) => !i.isAvailable).length;
  const onCount = items.length - offCount;
  const lowCount = items.filter(isLow).length;

  const sections = menu
    .map((category) => ({ category, shown: category.items.filter((i) => matches(i, needle, filter)) }))
    .filter((s) => s.shown.length > 0);

  // Scroll-spy: the category nearest the top is the active one in the sidebar.
  const [active, setActive] = useState<string | null>(menu[0]?.id ?? null);
  const sectionKey = sections.map((s) => s.category.id).join(",");
  useEffect(() => {
    const els = sectionKey
      .split(",")
      .filter(Boolean)
      .map((id) => document.getElementById(`cat-${id}`))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id.replace("cat-", ""), e.isIntersecting);
        const first = els.find((el) => seen.get(el.id.replace("cat-", "")));
        if (first) setActive(first.id.replace("cat-", ""));
      },
      { rootMargin: "-170px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sectionKey]);

  const toggleFilter = (next: Filter) => setFilter((cur) => (cur === next ? "all" : next));

  return (
    <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)]">
      {menu.length > 1 && (
        <nav
          aria-label={t("categories")}
          className="sticky top-[4.5rem] hidden max-h-[calc(100dvh-6rem)] self-start overflow-y-auto rounded-2xl border border-[#ececef] bg-white p-2 shadow-xs lg:block"
        >
          <ul className="space-y-0.5">
            {menu.map((category) => {
              const on = category.id === active;
              return (
                <li key={category.id}>
                  <a
                    href={`#cat-${category.id}`}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-2.5 text-[13.5px] transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none",
                      on
                        ? "bg-[#18181b] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(24,24,27,.5)]"
                        : "font-medium text-zinc-500 hover:text-zinc-900",
                    )}
                  >
                    <span className="min-w-0 truncate">{category.name}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-px text-[11.5px] font-semibold tabular-nums",
                        on ? "bg-white/20 text-white" : "bg-[#f4f4f5] text-zinc-500",
                      )}
                    >
                      {category.items.length}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <div className={cn("min-w-0", menu.length <= 1 && "lg:col-span-2")}>
        <div className="sticky top-14 z-10 -mx-1 mb-4 space-y-3 bg-[#f7f7f8]/[.88] px-1 py-3 backdrop-blur">
          {menu.length > 1 && (
            <nav aria-label={t("categories")} className="-mx-1 overflow-x-auto px-1 lg:hidden">
              <ul className="flex gap-2">
                {menu.map((category) => (
                  <li key={category.id} className="shrink-0">
                    <a
                      href={`#cat-${category.id}`}
                      className="flex min-h-9 items-center gap-1.5 rounded-full border border-[#ececef] bg-white px-3.5 text-[13px] font-medium text-zinc-700 focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none"
                    >
                      {category.name}
                      <span className="text-[12px] text-zinc-500 tabular-nums">{category.items.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <ul className="flex flex-wrap gap-2">
            <Pill dot="bg-orange-500 ring-[3px] ring-orange-500/15" count={onCount} label={t("pillOn")} active={filter === "on"} onClick={() => toggleFilter("on")} />
            {offCount > 0 && (
              <Pill dot="bg-zinc-400" count={offCount} label={t("pillOff")} active={filter === "off"} onClick={() => toggleFilter("off")} />
            )}
            {lowCount > 0 && (
              <Pill dot="bg-amber-500" count={lowCount} label={t("pillLow")} active={filter === "low"} onClick={() => toggleFilter("low")} />
            )}
          </ul>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-52 flex-1">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-zinc-400" />
              <label htmlFor="menu-q" className="sr-only">
                {t("search")}
              </label>
              <input
                id="menu-q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("searchPlaceholder")}
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-[#ececef] bg-white pr-3 pl-10 text-[14px] outline-none placeholder:text-zinc-500 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/12"
              />
            </div>
            <div role="group" aria-label={t("filterLabel")} className="flex gap-0.5 rounded-xl bg-[#ececef] p-1">
              {(
                [
                  ["all", t("filterAll")],
                  ["on", t("filterOn")],
                  ["off", t("filterOff")],
                ] as const
              ).map(([value, text]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    "h-9 rounded-[9px] px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none max-sm:min-h-11",
                    filter === value ? "bg-white text-zinc-900 shadow-[0_1px_3px_rgba(16,16,20,.12)]" : "text-zinc-600 hover:text-zinc-900",
                  )}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        </div>

        {sections.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#e2e2e6] py-12 text-center text-[14px] text-zinc-600">{t("noMatch")}</p>
        ) : (
          <div className="space-y-8">
            {sections.map(({ category, shown }) => {
              const off = category.items.filter((i) => !i.isAvailable).length;
              return (
                <section key={category.id} id={`cat-${category.id}`} aria-labelledby={`cat-title-${category.id}`} className="scroll-mt-44">
                  <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h2 id={`cat-title-${category.id}`} className="text-[17px] font-bold tracking-tight">
                      {category.name}
                    </h2>
                    <span className="rounded-full border border-[#ececef] bg-white px-2.5 py-0.5 text-[12px] font-medium text-zinc-600 tabular-nums">
                      {off > 0 ? (
                        <span className="text-red-700">{t("categoryOff", { n: off, total: category.items.length })}</span>
                      ) : (
                        t("categoryCount", { n: category.items.length })
                      )}
                    </span>
                    <BulkToggle category={category} />
                  </div>
                  <ul className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
                    {shown.map((item) => (
                      <DishCard key={item.id} item={item} error={errors[item.id]?.item} stockError={errors[item.id]?.stock} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Pill({ dot, count, label, active, onClick }: { dot: string; count: number; label: string; active: boolean; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "flex min-h-9 items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-[13px] text-zinc-600 transition-[transform,border-color] hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          active ? "border-zinc-900" : "border-[#ececef]",
        )}
      >
        <span aria-hidden className={cn("size-2 rounded-full", dot)} />
        <b className="font-bold text-zinc-900 tabular-nums">{count}</b>
        {label}
      </button>
    </li>
  );
}

/** "Turn all off / on" for one category. The first tap asks, the second one does it. */
function BulkToggle({ category }: { category: MenuCategory }) {
  const t = useTranslations("menu");
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const anyOn = category.items.some((i) => i.isAvailable);
  const target = !anyOn; // turning on only when nothing is on
  const ids = category.items.filter((i) => i.isAvailable !== target).map((i) => i.id);
  if (ids.length === 0) return null;
  const action = anyOn ? t("turnAllOff") : t("turnAllOn");

  return (
    <form action={setCategoryAvailability} className="ml-auto">
      <input type="hidden" name="itemIds" value={ids.join(",")} />
      <input type="hidden" name="isAvailable" value={target ? "true" : "false"} />
      <button
        type="submit"
        aria-label={t("bulkAria", { action, category: category.name })}
        onClick={(e) => {
          if (armed) return;
          e.preventDefault();
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 4000);
        }}
        onBlur={() => setArmed(false)}
        className={cn(
          "min-h-9 rounded-full border bg-white px-3.5 text-[12.5px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none",
          armed ? "border-red-300 text-red-700" : "border-[#e2e2e6] text-zinc-700 hover:border-zinc-400",
        )}
      >
        <span aria-live="polite">{armed ? t("confirmAgain") : action}</span>
      </button>
    </form>
  );
}

function DishCard({ item, error, stockError }: { item: MenuItem; error?: string; stockError?: string }) {
  const t = useTranslations("menu");
  const on = item.isAvailable;
  const left = item.stockLeft ?? null;
  return (
    <li
      id={`item-${item.id}`}
      className={cn(
        "scroll-mt-44 rounded-2xl border p-4 shadow-[0_1px_2px_rgba(16,16,20,.04)] transition-[transform,box-shadow,border-color] duration-150",
        "hover:-translate-y-0.5 hover:border-[#e2e2e6] hover:shadow-[0_12px_28px_-16px_rgba(16,16,20,.22)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        on ? "border-[#ececef] bg-white" : "border-[#ececef] bg-[#fbfbfb]",
      )}
    >
      <div className="flex items-start gap-3">
        {item.photoUrl && (
          <img src={item.photoUrl} alt="" loading="lazy" className={cn("size-10 shrink-0 rounded-lg object-cover", !on && "opacity-40 grayscale")} />
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
          <p className={cn("min-w-0 text-[15px] leading-snug font-semibold tracking-tight capitalize", on ? "text-zinc-900" : "text-zinc-400")} title={item.name}>
            {item.name}
          </p>
          {!on && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11.5px] font-semibold text-zinc-600">{t("soldOut")}</span>}
        </div>
        <form action={setAvailability} className="shrink-0">
          <input type="hidden" name="itemId" value={item.id} />
          <input type="hidden" name="isAvailable" value={on ? "false" : "true"} />
          <button
            type="submit"
            role="switch"
            aria-checked={on}
            aria-label={t("toggle", { name: item.name })}
            title={on ? t("markSoldOut") : t("markAvailable")}
            className={cn(
              "relative block h-[26px] w-[46px] rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:ring-offset-2 focus-visible:outline-none",
              on ? "bg-[#e2531f] shadow-[0_4px_10px_-3px_rgba(226,83,31,.55)]" : "bg-zinc-200 hover:bg-zinc-300",
            )}
          >
            <span aria-hidden className={cn("absolute top-[3px] left-[3px] size-5 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none", on && "translate-x-5")} />
          </button>
        </form>
      </div>

      {/* Price and portion count; the count opens its own small editor underneath. */}
      <details className="group" open={!!stockError}>
        <summary className="mt-3.5 flex cursor-pointer list-none flex-wrap items-center gap-x-2.5 gap-y-1 [&::-webkit-details-marker]:hidden">
          <span className={cn("text-[18px] font-bold tabular-nums", on ? "text-zinc-900" : "text-zinc-400")}>{formatTaka(item.priceTaka)}</span>
          {left === null ? (
            <span className="flex h-[26px] items-center gap-1 rounded-full bg-[#f4f4f5] px-2.5 text-[12px] font-medium text-zinc-600 transition-colors group-open:bg-zinc-200 hover:bg-zinc-200">
              <Icon name="plus" className="size-3" />
              {t("addCount")}
            </span>
          ) : (
            <span
              className={cn(
                "flex h-[26px] items-center rounded-full px-2.5 text-[12px] font-semibold tabular-nums",
                left === 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800",
              )}
            >
              {t("left", { n: left })}
            </span>
          )}
        </summary>
        <form action={setStock} className="mt-2.5 flex flex-wrap items-center gap-2">
          <input type="hidden" name="itemId" value={item.id} />
          <label className="flex h-9 items-center gap-2 rounded-lg border border-[#ececef] bg-white pr-1 pl-3 focus-within:border-orange-500">
            <span className="text-[12.5px] font-medium text-zinc-600">{t("portionsLeft")}</span>
            <input
              name="stockLeft"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              defaultValue={left ?? ""}
              placeholder="20"
              aria-label={t("countFor", { name: item.name })}
              className="w-14 bg-transparent text-right text-[15px] font-semibold tabular-nums outline-none"
            />
          </label>
          <button type="submit" className="h-9 rounded-lg bg-primary px-3.5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            {t("saveCount")}
          </button>
          {left !== null && (
            <button type="submit" name="clear" value="1" className="h-9 rounded-lg px-2.5 text-[13px] font-medium text-zinc-600 transition-colors hover:text-zinc-900">
              {t("stopCounting")}
            </button>
          )}
          <p className="w-full text-[12px] text-zinc-600">{t("countHint")}</p>
          {stockError && <p className="w-full text-[13px] font-medium text-red-700">{stockError}</p>}
        </form>
      </details>
      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-red-700">
          <Icon name="alert" className="size-3.5" />
          {error}
        </p>
      )}
    </li>
  );
}
