import Link from "next/link";
import { useTranslations } from "next-intl";
import { openOrder } from "@/actions/orders";
import { Icon, type IconName } from "@/components/icons";
import { EmptyState } from "@/components/app/empty-state";
import { Notice } from "@/components/app/field";
import { FloorDashboard } from "@/components/floor/floor-dashboard";
import { FullscreenButton } from "@/components/fullscreen-button";
import type {
  Floor,
  FloorTable,
  TableStatus,
  User,
} from "@/lib/api/types";
import type { ErrorReader } from "@/lib/error-reader";
import { formatTaka, formatTime, minutesSince } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { TableSceneView } from "@/components/views/table-scene-view";
import { TablesBoard } from "@/components/tables/tables-board";
import { SEGMENTED, segmentItem } from "@/components/tables/segmented";
import { TablesCardsProvider } from "@/components/tables/tables-cards-context";
import { TablesToolbarControls } from "@/components/tables/tables-toolbar-controls";
import { billRoles } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** The most tiles drawn at once; past it, search or the busy/free filter narrows the list. */
const MAX_TILES = 240;
type Show = "all" | "busy" | "free";
type Layout = "cards" | "3d";
const STATUSES: TableStatus[] = ["free", "occupied", "needs_approval", "food_ready", "bill_requested"];

/** The stat strip: one card per status, with its icon and dot colour. */
const STAT_DOT: Record<TableStatus, { dot: string; ring: string; chip: string }> = {
  free: { dot: "bg-zinc-300", ring: "ring-zinc-200", chip: "bg-zinc-50" },
  occupied: { dot: "bg-[#e2531f]", ring: "ring-[#e2531f]/20", chip: "bg-orange-50" },
  needs_approval: { dot: "bg-orange-500", ring: "ring-orange-500/20", chip: "bg-orange-50" },
  food_ready: { dot: "bg-emerald-600", ring: "ring-emerald-600/20", chip: "bg-emerald-50" },
  bill_requested: { dot: "bg-blue-600", ring: "ring-blue-600/20", chip: "bg-blue-50" },
};

/** One look per table state: the card, its status pill and the legend swatch. */
const TONES: Record<
  TableStatus,
  { icon: IconName; tile: string; pill: string; swatch: string }
> = {
  free: {
    icon: "plus",
    tile: "border-border bg-white shadow-xs hover:border-select hover:shadow-md",
    pill: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 ring-inset",
    swatch: "bg-white ring-1 ring-zinc-300",
  },
  occupied: {
    icon: "users",
    tile: "border-zinc-900 bg-zinc-900 text-white shadow-sm hover:bg-zinc-800",
    pill: "bg-white/15 text-white",
    swatch: "bg-zinc-900",
  },
  needs_approval: {
    icon: "bell",
    tile: "border-orange-400 bg-orange-50 shadow-sm hover:bg-orange-100",
    pill: "bg-orange-500 text-white",
    swatch: "bg-orange-500",
  },
  food_ready: {
    icon: "checkCircle",
    tile: "border-emerald-500 bg-emerald-50 shadow-sm hover:bg-emerald-100",
    pill: "bg-emerald-600 text-white",
    swatch: "bg-emerald-600",
  },
  bill_requested: {
    icon: "receipt",
    tile: "border-blue-500 bg-blue-50 shadow-sm hover:bg-blue-100",
    pill: "bg-blue-600 text-white",
    swatch: "bg-blue-600",
  },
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
          className="rounded-2xl border bg-card p-3 sm:p-5"
        >
          <h2 id="parcels-title" className="mb-3 text-[15px] font-semibold">
            {t("parcels.title")}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {floor.parcels!.map((p) => {
              const empty = p.totalTaka === 0;
              return (
                <li key={p.id}>
                  <Link
                    href={orderHref(p.id)}
                    className="flex h-full flex-col gap-1 rounded-xl border bg-white p-3 hover:border-zinc-400 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="flex items-center gap-1.5 text-[18px] font-bold tabular-nums">
                      <Icon name="bag" className="size-4 text-orange-600" />
                      {p.tokenNo != null
                        ? t("parcels.token", { token: p.tokenNo })
                        : `#${p.number}`}
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums">
                      {formatTaka(p.totalTaka)}
                    </span>
                    <span
                      className={cn(
                        "mt-auto w-fit rounded-full px-2 py-0.5 text-[12px] font-semibold",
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
          className="rounded-2xl border bg-card p-3 sm:p-5"
        >
          <h2 id="pickups-title" className="mb-3 text-[15px] font-semibold">
            {t("pickups.title")}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {floor.pickups!.map((p) => (
              <li key={p.id}>
                <Link
                  href={orderHref(p.id)}
                  className="flex h-full flex-col gap-1 rounded-xl border bg-white p-3 hover:border-zinc-400 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="flex items-center gap-1.5 text-[18px] font-bold tabular-nums">
                    <Icon name="bag" className="size-4 text-orange-600" />
                    {t("pickups.token", { token: p.tokenNo })}
                    {p.type === "delivery" && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                        {t("pickups.delivery")}
                      </span>
                    )}
                  </span>
                  {p.guestName && (
                    <span className="truncate text-[13.5px] text-muted-foreground">
                      {p.guestName}
                    </span>
                  )}
                  <span className="text-[13px] font-semibold tabular-nums">
                    {formatTaka(p.totalTaka)}
                  </span>
                  <span
                    className={cn(
                      "mt-auto w-fit rounded-full px-2 py-0.5 text-[12px] font-semibold",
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
  const view: Layout = error.param("view") === "3d" || error.param("view") === "room" ? "3d" : "cards";
  const areaId = floor.areas.length > 1 ? (area?.id ?? null) : null;
  const tables = area?.tables ?? [];
  const multiAreaCards = view === "cards" && floor.areas.length > 1;
  const boardAreas = multiAreaCards
    ? floor.areas
    : area
      ? [{ id: area.id, name: area.name, tables: area.tables }]
      : [];
  const countTables = multiAreaCards
    ? floor.areas.flatMap((a) => a.tables)
    : tables;
  const busyCount = countTables.filter((table) => table.status !== "free").length;
  const href = (next: { area?: string; show?: Show; view?: Layout; status?: TableStatus | null }) => {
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
    const layout = next.view ?? view;
    if (layout === "3d") params.set("view", "3d");
    const qs = params.toString();
    return qs ? `/tables?${qs}` : "/tables";
  };
  const areaTabHref = (id: string) =>
    multiAreaCards ? `${href({ show, view })}#area-${id}` : href({ area: id });
  const inner = (
    <>
      {/* One toolbar: area, search, busy/free, full screen. Stays on top while the cards scroll. */}
      <div className="sticky top-14 z-10 in-[:fullscreen]:top-0 space-y-3 border-b border-[#ececf0] bg-white/90 px-[18px] py-3.5 backdrop-blur">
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
          {view === "3d" && <input type="hidden" name="view" value="3d" />}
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
            className="h-[42px] w-full rounded-xl border border-transparent bg-[#f6f6f8] pr-3 pl-9 text-[14px] outline-none placeholder:text-zinc-500 focus:border-orange-500 focus:bg-white focus:ring-3 focus:ring-orange-500/15"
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
      <div className="flex flex-wrap items-center gap-2">
          {view === "cards" ? <TablesToolbarControls /> : null}
          <nav
            aria-label={t("layout.label")}
            className={SEGMENTED}
          >
            {(
              [
                ["cards", t("layout.cards")],
                ["3d", t("layout.scene")],
              ] as const
            ).map(([value, text]) => (
              <Link
                key={value}
                href={href({ view: value })}
                scroll={false}
                aria-current={view === value ? "page" : undefined}
                className={segmentItem(view === value)}
              >
                {text}
              </Link>
            ))}
          </nav>
          <FullscreenButton
            targetId="tables-board"
            className="ml-auto h-10 rounded-xl border-[#0f1115] bg-[#0f1115] text-white shadow-none hover:bg-zinc-800 max-sm:min-h-11"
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
        ) : view === "3d" ? (
          <SceneBoard tables={tables} query={query} show={show} status={status} />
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
      <ul aria-label={tStats("label")} className="grid grid-cols-3 gap-3 md:grid-cols-5">
        {STATUSES.map((st) => {
          const active = status === st;
          const dot = STAT_DOT[st];
          return (
            <li key={st}>
              <Link
                href={href({ status: active ? null : st })}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full min-h-11 flex-col gap-2 rounded-2xl border bg-white p-3.5 transition-colors hover:border-zinc-300 focus-visible:ring-3 focus-visible:ring-orange-500/30 focus-visible:outline-none sm:p-4",
                  active ? "border-orange-500 ring-2 ring-orange-500/20" : "border-[#ececf0]",
                )}
              >
                <span aria-hidden className={cn("flex size-9 items-center justify-center rounded-xl", dot.chip)}>
                  <span className={cn("size-3 rounded-full ring-4", dot.dot, dot.ring)} />
                </span>
                <span className="text-2xl leading-none font-extrabold tabular-nums">{counts[st]}</span>
                <span className="text-[11.5px] font-medium text-zinc-600">
                  {tStatus(st)}
                  {st === "free" ? <span className="ml-1 text-zinc-500">{tStats("seatsFree", { n: seatsFree })}</span> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <section
        id="tables-board"
        aria-label={t("tablesTitle")}
        className="overflow-clip rounded-2xl border border-[#ececf0] bg-[#f6f6f8] fullscreen:overflow-y-auto fullscreen:rounded-none fullscreen:border-0"
      >
        {view === "cards" ? (
          <TablesCardsProvider>{inner}</TablesCardsProvider>
        ) : (
          inner
        )}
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
    <div className="-mx-4 -mt-6 -mb-28 bg-[#f6f6f8] px-4 pt-6 pb-28 sm:-mx-6 sm:px-6 md:-mb-10 md:pb-10 lg:-mx-8 lg:px-8">
    <div className="mx-auto max-w-[1280px] space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span
            aria-hidden
            className="flex size-[52px] shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#e2531f] to-[#ff7a3d] text-white shadow-[0_8px_20px_-8px_rgba(226,83,31,.6)]"
          >
            <Icon name="seat" className="size-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">
              {tNav("tables")}
            </h1>
            <p className="mt-0.5 text-[14px] text-muted-foreground">
              {t("summary", { busy, total: all.length })}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Legend />
        </div>
      </header>
      {error.message && <Notice>{error.message}</Notice>}
      <TablesSection floor={floor} error={error} />
    </div>
    </div>
  );
}


function Legend() {
  const t = useTranslations("floor");
  const tStatus = useTranslations("tableStatus");
  const order: TableStatus[] = [
    "free",
    "occupied",
    "needs_approval",
    "food_ready",
    "bill_requested",
  ];
  return (
    <ul
      aria-label={t("legend")}
      className="flex flex-wrap gap-x-4 gap-y-1.5 rounded-full border border-[#ececf0] bg-white px-3.5 py-2 text-[12.5px] font-medium text-zinc-600"
    >
      {order.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn("size-2.5 rounded-full", TONES[status].swatch)}
          />
          {tStatus(status)}
        </li>
      ))}
    </ul>
  );
}

/** Tables that match the search and the busy/free filter, in table-number order. */
function matchingTables(tables: FloorTable[], query: string, show: Show, status: TableStatus | null = null) {
  const q = query.trim().toLowerCase();
  return tables
    .filter(
      (table) =>
        (!q || table.label.toLowerCase().includes(q)) &&
        (!status || table.status === status) &&
        (show === "all" ||
          (show === "busy"
            ? table.status !== "free"
            : table.status === "free")),
    )
    .sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { numeric: true }),
    );
}

/** The cards in table-number order, so a table is always in the same place. Capped at MAX_TILES. */
function TableBoard({
  tables,
  query,
  show,
}: {
  tables: FloorTable[];
  query: string;
  show: Show;
}) {
  const t = useTranslations("floor");
  const matches = matchingTables(tables, query, show);
  const shown = matches.slice(0, MAX_TILES);
  if (shown.length === 0)
    return (
      <p className="rounded-xl border border-dashed py-12 text-center text-[14px] text-muted-foreground">
        {t("noMatch")}
      </p>
    );
  return (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(156px,1fr))] sm:gap-3">
        {shown.map((table) => (
          <li key={table.id}>
            <BoardCard table={table} back="/tables" />
          </li>
        ))}
      </ul>
      {matches.length > shown.length && (
        <p className="mt-3 text-center text-[13px] text-muted-foreground">
          {t("capped", { shown: shown.length, total: matches.length })}
        </p>
      )}
    </>
  );
}

/** The 3D room for the tables that match the search and the busy/free filter. */
function SceneBoard({
  tables,
  query,
  show,
  status,
}: {
  tables: FloorTable[];
  query: string;
  show: Show;
  status: TableStatus | null;
}) {
  const t = useTranslations("floor");
  const matches = matchingTables(tables, query, show, status);
  const shown = matches.slice(0, MAX_TILES);
  if (shown.length === 0)
    return (
      <p className="rounded-xl border border-dashed py-12 text-center text-[14px] text-muted-foreground">
        {t("noMatch")}
      </p>
    );
  return (
    <>
      <TableSceneView
        tables={shown.map((table) => ({
          id: table.id,
          label: table.label,
          seats: table.seats,
          status: table.status,
          gridX: table.gridX,
          gridY: table.gridY,
          orderId: table.order?.id ?? null,
          totalTaka: table.order?.totalTaka ?? null,
        }))}
      />
      {matches.length > shown.length && (
        <p className="mt-3 text-center text-[13px] text-muted-foreground">
          {t("capped", { shown: shown.length, total: matches.length })}
        </p>
      )}
    </>
  );
}

/**
 * One table: number and status pill on top, seats (or the bill and time) below.
 * Free tables are plain white, seated ones dark, the ones that need someone use their status colour.
 */
function BoardCard({
  table,
  back,
  wide = false,
}: {
  table: FloorTable;
  back: "/floor" | "/tables";
  /** The Floor page's busy cards: bigger, amount | time split by a rule. */
  wide?: boolean;
}) {
  const t = useTranslations("floor");
  const tStatus = useTranslations("tableStatus");
  const tone = TONES[table.status];
  const dark = table.status === "occupied";
  const label = t("tableAria", {
    table: table.label,
    status: tStatus(table.status),
  });
  const minutes = table.order ? minutesSince(table.order.openedAt) : 0;
  const time =
    minutes < 60
      ? t("minutes", { n: minutes })
      : t("hours", { h: Math.floor(minutes / 60), m: minutes % 60 });
  const card = cn(
    "group flex w-full flex-col justify-between rounded-xl border text-left",
    wide ? "h-[118px] p-4" : "h-[108px] p-3",
    " transition-[border-color,box-shadow,background-color] duration-150 focus-visible:ring-3 focus-visible:ring-select/30 focus-visible:outline-none",
    tone.tile,
  );
  const body = (
    <>
      <span className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "min-w-0 truncate text-[24px] leading-none font-bold tracking-tight tabular-nums",
            !dark && "text-zinc-900",
          )}
          title={table.label}
        >
          {table.label}
        </span>
        <span
          className={cn(
            "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-semibold",
            tone.pill,
          )}
        >
          {table.status !== "free" && (
            <Icon
              name={tone.icon}
              className={cn(
                "size-3.5",
                table.status === "needs_approval" && "animate-pulse",
              )}
            />
          )}
          {tStatus(table.status)}
        </span>
      </span>
      {table.nextReservation && table.status === "free" && (
        <span className="truncate text-[11.5px] font-semibold text-sky-700">
          {t("booked", {
            time: formatTime(table.nextReservation.at, "Asia/Dhaka"),
            name: table.nextReservation.name,
            n: table.nextReservation.partySize,
          })}
        </span>
      )}
      <span
        className={cn(
          "flex items-center justify-between gap-2 text-[13px] font-medium tabular-nums",
          wide && table.order && "justify-start gap-4",
          dark ? "text-zinc-300" : "text-zinc-500",
        )}
      >
        {table.order ? (
          <>
            <span
              className={cn(
                "truncate font-bold",
                wide ? "text-[18px]" : "text-[15px]",
                dark ? "text-white" : "text-zinc-900",
              )}
            >
              {formatTaka(table.order.totalTaka)}
            </span>
            {wide && <span aria-hidden className={cn("h-6 w-px", dark ? "bg-white/20" : "bg-zinc-200")} />}
            <span className={cn("flex shrink-0 items-center gap-1", wide && "mr-auto text-[14px]")}>
              <Icon name="clock" className="size-3.5" />
              {time}
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1">
              <Icon name="seat" className="size-3.5" />
              {t("seats", { n: table.seats })}
            </span>
            <span className="flex items-center gap-0.5 font-semibold text-select opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Icon name="plus" className="size-3.5" />
              {t("open")}
            </span>
          </>
        )}
      </span>
    </>
  );
  if (table.order) {
    return (
      <Link
        href={orderHref(table.order.id)}
        aria-label={label}
        className={card}
      >
        {body}
      </Link>
    );
  }
  return (
    <form action={openOrder}>
      <input type="hidden" name="tableId" value={table.id} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" aria-label={label} className={card}>
        {body}
      </button>
    </form>
  );
}
