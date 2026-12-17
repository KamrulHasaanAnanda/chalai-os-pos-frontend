import Link from "next/link";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/app/empty-state";
import { Notice } from "@/components/app/field";
import { FloorDashboard } from "@/components/floor/floor-dashboard";
import { FullscreenButton } from "@/components/fullscreen-button";
import type {
  Floor,
  TableStatus,
  User,
} from "@/lib/api/types";
import type { ErrorReader } from "@/lib/error-reader";
import { formatTaka } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { TablesBoard } from "@/components/tables/tables-board";
import { SEGMENTED, segmentItem } from "@/components/tables/segmented";
import { TablesCardsProvider } from "@/components/tables/tables-cards-context";
import { TablesToolbarControls } from "@/components/tables/tables-toolbar-controls";
import { billRoles } from "@/lib/roles";
import { cn } from "@/lib/utils";

type Show = "all" | "busy" | "free";
const STATUSES: TableStatus[] = ["free", "occupied", "needs_approval", "food_ready", "bill_requested"];

/** The stat strip: one pill per status. It is also the colour key for the cards below. */
const STAT_DOT: Record<TableStatus, { dot: string; border: string }> = {
  free: { dot: "bg-zinc-400", border: "border-zinc-500" },
  occupied: { dot: "bg-[#e2531f]", border: "border-[#e2531f]" },
  needs_approval: { dot: "bg-orange-500", border: "border-orange-500" },
  food_ready: { dot: "bg-emerald-600", border: "border-emerald-600" },
  bill_requested: { dot: "bg-blue-600", border: "border-blue-600" },
};

/** The floor plan: one tile per table, coloured by status. A free table opens an order, a busy one goes to it. */
export function FloorView({
  floor,
  user,
  timeZone,
  error,
}: {
  floor: Floor;
  user: User;
  /** Missing in the demo, which has no attendance. */
  timeZone?: string;
  error: ErrorReader;
}) {
  const t = useTranslations("floor");
  const receipt = billRoles.includes(user.role) ? error.param("receipt") : undefined;

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <FloorDashboard
        floor={floor}
        user={user}
        timeZone={timeZone}
        errorMessage={error.message || undefined}
        receipt={receipt}
      />


      {(floor.parcels?.length ?? 0) > 0 && (
        <section
          aria-labelledby="parcels-title"
          className="rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-3 sm:p-5"
        >
          <h2 id="parcels-title" className="mb-3 text-[17px] font-medium text-[#111827]">
            {t("parcels.title")}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {floor.parcels!.map((p) => {
              const empty = p.totalTaka === 0;
              return (
                <li key={p.id}>
                  <Link
                    href={orderHref(p.id)}
                    className="flex h-full flex-col gap-1 rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-3 hover:border-slate-300 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                  >
                    <span className="flex items-center gap-1.5 text-[18px] font-medium tabular-nums">
                      <Icon name="bag" className="size-4 text-gray-500" />
                      {p.tokenNo != null
                        ? t("parcels.token", { token: p.tokenNo })
                        : `#${p.number}`}
                    </span>
                    <span className="text-[13px] font-medium tabular-nums">
                      {formatTaka(p.totalTaka)}
                    </span>
                    <span
                      className={cn(
                        "mt-auto w-fit rounded-full px-2 py-0.5 text-[12px] font-medium",
                        empty
                          ? "bg-zinc-100 text-zinc-600"
                          : p.readyRounds > 0
                            ? "bg-emerald-100 text-emerald-900"
                            : p.billRequested
                              ? "bg-sky-100 text-sky-900"
                              : "bg-amber-100 text-amber-900",
                      )}
                    >
                      {empty
                        ? t("parcels.empty")
                        : p.readyRounds > 0
                          ? t("parcels.ready")
                          : p.billRequested
                            ? t("parcels.bill")
                            : t("parcels.cooking")}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(floor.pickups?.length ?? 0) > 0 && (
        <section
          aria-labelledby="pickups-title"
          className="rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-3 sm:p-5"
        >
          <h2 id="pickups-title" className="mb-3 text-[17px] font-medium text-[#111827]">
            {t("pickups.title")}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {floor.pickups!.map((p) => (
              <li key={p.id}>
                <Link
                  href={orderHref(p.id)}
                  className="flex h-full flex-col gap-1 rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] p-3 hover:border-slate-300 hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:outline-none"
                >
                  <span className="flex items-center gap-1.5 text-[18px] font-medium tabular-nums">
                    <Icon name="bag" className="size-4 text-gray-500" />
                    {t("pickups.token", { token: p.tokenNo })}
                    {p.type === "delivery" && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-medium text-emerald-800 ring-1 ring-emerald-200">
                        {t("pickups.delivery")}
                      </span>
                    )}
                  </span>
                  {p.guestName && (
                    <span className="truncate text-[13.5px] text-muted-foreground">
                      {p.guestName}
                    </span>
                  )}
                  <span className="text-[13px] font-medium tabular-nums">
                    {formatTaka(p.totalTaka)}
                  </span>
                  <span
                    className={cn(
                      "mt-auto w-fit rounded-full px-2 py-0.5 text-[12px] font-medium",
                      p.pendingRounds > 0
                        ? "bg-amber-100 text-amber-900"
                        : p.readyRounds > 0
                          ? "bg-emerald-100 text-emerald-900"
                          : p.billRequested
                            ? "bg-sky-100 text-sky-900"
                            : "bg-zinc-100 text-zinc-700",
                    )}
                  >
                    {p.pendingRounds > 0
                      ? t("pickups.toApprove")
                      : p.readyRounds > 0
                        ? t("pickups.ready")
                        : t("pickups.cooking")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The Tables tab: every table, by area, with search and the busy/free filter. */
export function TablesSection({
  floor,
  error,
}: {
  floor: Floor;
  error: ErrorReader;
}) {
  const t = useTranslations("floor");
  const area =
    floor.areas.find((a) => a.id === error.param("area")) ?? floor.areas[0];
  const query = error.param("q") ?? "";
  const show: Show =
    (["busy", "free"] as const).find((v) => v === error.param("show")) ?? "all";
  const status = STATUSES.find((v) => v === error.param("status")) ?? null;
  const areaId = floor.areas.length > 1 ? (area?.id ?? null) : null;
  const multiAreaCards = floor.areas.length > 1;
  const boardAreas = multiAreaCards
    ? floor.areas
    : area
      ? [{ id: area.id, name: area.name, tables: area.tables }]
      : [];
  const countTables = multiAreaCards
    ? floor.areas.flatMap((a) => a.tables)
    : (area?.tables ?? []);
  const busyCount = countTables.filter((table) => table.status !== "free").length;
  const href = (next: { area?: string; show?: Show; status?: TableStatus | null }) => {
    const params = new URLSearchParams();
    const a = next.area ?? areaId;
    if (a) params.set("area", a);
    // A new area starts fresh; a new filter keeps the search.
    if (!next.area && query.trim()) params.set("q", query.trim());
    const sh = "status" in next ? "all" : (next.show ?? (next.area ? "all" : show));
    if (sh !== "all") params.set("show", sh);
    // A stat card sets one status and clears the busy/free filter; a new busy/free filter or area clears the status.
    const st = "status" in next ? next.status : next.show || next.area ? null : status;
    if (st) params.set("status", st);
    const qs = params.toString();
    return qs ? `/tables?${qs}` : "/tables";
  };
  const areaTabHref = (id: string) =>
    multiAreaCards ? `${href({ show })}#area-${id}` : href({ area: id });
  const inner = (
    <>
      {/* One toolbar: area, search, busy/free, full screen. Stays on top while the cards scroll. */}
      <div className="sticky top-14 z-30 in-[:fullscreen]:top-0 space-y-2 rounded-t-lg border-b border-[#e5e7eb] bg-white px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        {floor.areas.length > 1 && (
          <nav
            aria-label={t("areas")}
            className={SEGMENTED}
          >
            {floor.areas.map((a) => {
              const active = a.id === area?.id;
              const n = a.tables.filter(
                (table) => table.status !== "free",
              ).length;
              return (
                <Link
                  key={a.id}
                  href={areaTabHref(a.id)}
                  scroll={multiAreaCards ? true : false}
                  aria-current={active ? "page" : undefined}
                  className={segmentItem(active)}
                >
                  {a.name}
                  <span
                    className={cn(
                      "text-[11.5px] font-medium",
                      active ? "text-select" : "text-zinc-500",
                    )}
                  >
                    {t("areaBusy", { busy: n, total: a.tables.length })}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}
        <form
          action="/tables"
          className="relative w-full flex-1 sm:min-w-52"
          role="search"
        >
          {!multiAreaCards && areaId && (
            <input type="hidden" name="area" value={areaId} />
          )}
          {show !== "all" && <input type="hidden" name="show" value={show} />}
          {status && <input type="hidden" name="status" value={status} />}
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <label className="sr-only" htmlFor="floor-q">
            {t("search")}
          </label>
          <input
            id="floor-q"
            type="search"
            name="q"
            defaultValue={query}
            placeholder={t("searchPlaceholder")}
            className="h-10 w-full rounded-lg border border-[#e5e7eb] bg-white pr-3 pl-9 text-[14px] outline-none placeholder:text-[#6b7280] focus:border-gray-400"
          />
        </form>
        <nav
          aria-label={t("showLabel")}
          className={SEGMENTED}
        >
          {(
            [
              ["all", t("show.all", { n: countTables.length })],
              ["busy", t("show.busy", { n: busyCount })],
              ["free", t("show.free", { n: countTables.length - busyCount })],
            ] as const
          ).map(([value, text]) => (
            <Link
              key={value}
              href={href({ show: value })}
              scroll={false}
              aria-current={show === value && !status ? "page" : undefined}
              className={segmentItem(show === value && !status, true)}
            >
              {text}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto">
          <TablesToolbarControls />
          <FullscreenButton
            targetId="tables-board"
            className="ml-auto h-[38px] shrink-0 rounded-lg border-[#e5e7eb] bg-white px-3 text-[13px] font-medium text-[#111827] shadow-none hover:bg-neutral-50 max-sm:min-h-11"
          />
      </div>
      </div>

      <div className="p-[18px]">
        {!area ? (
          <EmptyState
            icon="grid"
            title={t("noTablesTitle")}
            body={t("noTables")}
          />
        ) : boardAreas.length > 0 ? (
          <TablesBoard
            areas={boardAreas}
            query={query}
            show={show}
            status={status}
            scrollToAreaId={multiAreaCards ? areaId : null}
          />
        ) : null}
      </div>
    </>
  );

  const counts = Object.fromEntries(STATUSES.map((st) => [st, countTables.filter((x) => x.status === st).length])) as Record<TableStatus, number>;
  const seatsFree = countTables.filter((x) => x.status === "free").reduce((n, x) => n + x.seats, 0);
  const tStatus = useTranslations("tableStatus");
  const tStats = useTranslations("floor.tableStats");

  return (
    <div className="space-y-5">
      <ul aria-label={tStats("label")} className="grid grid-cols-3 gap-2.5 md:grid-cols-5">
        {STATUSES.map((st) => {
          const active = status === st;
          const dot = STAT_DOT[st];
          return (
            <li key={st}>
              <Link
                href={href({ status: active ? null : st })}
                scroll={false}
                aria-current={active ? "page" : undefined}
                title={st === "free" ? tStats("seatsFree", { n: seatsFree }).replace(/^[\s·]+/, "") : undefined}
                className={cn(
                  "flex h-full min-h-11 items-center gap-2.5 rounded-lg border bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(17,24,39,.05)] whitespace-nowrap transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-slate-400/50 focus-visible:outline-none max-sm:gap-2 max-sm:px-2.5",
                  active ? dot.border : "border-[#e5e7eb] hover:border-slate-300",
                )}
              >
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot.dot)} />
                <span className="text-[20px] leading-none font-medium text-[#111827] tabular-nums">{counts[st]}</span>
                <span className="min-w-0 truncate text-[13px] font-normal text-gray-500">{tStatus(st)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <section
        id="tables-board"
        aria-label={t("tablesTitle")}
        className="overflow-clip rounded-lg border border-[#e5e7eb] bg-white shadow-[0_1px_2px_rgba(17,24,39,.05)] fullscreen:overflow-y-auto fullscreen:rounded-none fullscreen:border-0"
      >
        <TablesCardsProvider>{inner}</TablesCardsProvider>
      </section>
    </div>
  );
}

/** The Tables tab: a title like the other pages, then every table. */
export function TablesView({
  floor,
  error,
}: {
  floor: Floor;
  error: ErrorReader;
}) {
  const t = useTranslations("floor");
  const tNav = useTranslations("nav");
  const all = floor.areas.flatMap((a) => a.tables);
  const busy = all.filter((table) => table.status !== "free").length;
  return (
    <div className="[main:has(&)]:bg-[#f4f5f7]">
    <div className="mx-auto max-w-[1280px] space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center">
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight font-medium tracking-tight text-[#111827]">
              {tNav("tables")}
            </h1>
            <p className="mt-0.5 text-[14px] text-gray-500">
              {t("summary", { busy, total: all.length })}
            </p>
          </div>
        </div>
      </header>
      {error.message && <Notice>{error.message}</Notice>}
      <TablesSection floor={floor} error={error} />
    </div>
    </div>
  );
}
