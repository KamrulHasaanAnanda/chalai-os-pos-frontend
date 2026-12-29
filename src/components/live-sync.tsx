"use client";
// Client component: owns the browser's Socket.IO connection (the only browser → backend link), refreshes the
// current page when the server says something changed, and polls while the socket is down.

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { LiveStatus, type LiveLabels } from "@/components/live-status";
import Link from "next/link";
import { PRINTING_EVENT } from "@/components/print/kot-print";
import { KITCHEN_CHANGED_EVENT } from "@/components/print/kot-printer";
import { markOnline, probe, startOffline, useOutbox } from "@/lib/offline/outbox";

const demo = process.env.CHALAI_DEMO === "1";

/** Fired on every realtime event; the notification bell listens for it. */
export const LIVE_CHANGED_EVENT = "chalai:live-changed";

type Payload = {
  tableId?: string;
  orderId?: string;
  roundId?: string;
  menuItemId?: string;
};
type Rule = { events: string[]; pollMs: number; orderId?: string };

const realtimeUrl = (
  process.env.NEXT_PUBLIC_REALTIME_URL ?? "http://localhost:4000"
).replace(/\/$/, "");
const events = [
  "floor.changed",
  "order.changed",
  "kitchen.changed",
  "menu.changed",
] as const;

/** Which events each page cares about, and how often it polls when the socket is disconnected. */
function ruleFor(path: string): Rule | null {
  if (path === "/floor" || path === "/tables")
    return { events: ["floor.changed", "order.changed"], pollMs: 20_000 };
  if (path === "/kitchen")
    return { events: ["kitchen.changed"], pollMs: 15_000 };
  if (path === "/incoming")
    return { events: ["floor.changed", "order.changed"], pollMs: 20_000 };
  if (path === "/orders")
    return { events: ["order.changed", "floor.changed"], pollMs: 30_000 };
  if (path === "/menu") return { events: ["menu.changed"], pollMs: 30_000 };
  const order = path.match(/^\/orders\/([^/]+)(?:\/bill)?$/);
  if (order) {
    return {
      events: ["order.changed", "kitchen.changed", "menu.changed"],
      pollMs: 20_000,
      orderId: decodeURIComponent(order[1]),
    };
  }
  return null;
}

export function LiveSync({
  labels,
  dark = false,
  offlineLabels,
}: {
  labels: LiveLabels;
  dark?: boolean;
  /** "Syncing ({n})" and the link to the offline till (pos-offline spec). */
  offlineLabels?: { syncing: string; openTill: string };
}) {
  const router = useRouter();
  const path = usePathname();
  const outbox = useOutbox();
  useEffect(() => {
    if (!demo) startOffline();
  }, []);
  const [status, setStatus] = useState<"connecting" | "live" | "offline">(
    "connecting",
  );

  // The event handler lives for the whole socket; it reads the current page through refs.
  const ruleRef = useRef<Rule | null>(null);
  const routerRef = useRef(router);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const printing = useRef(false);
  useEffect(() => {
    ruleRef.current = ruleFor(path);
    routerRef.current = router;
  }, [path, router]);

  useEffect(() => {
    const refresh = () => {
      clearTimeout(timer.current);
      // Debounced: one burst of events (e.g. a payment that frees a table) becomes one refetch.
      timer.current = setTimeout(() => routerRef.current.refresh(), 300);
    };

    let stopped = false;
    const socket = io(`${realtimeUrl}/realtime`, {
      // Called on every (re)connection attempt, so each one uses a fresh single-use ticket.
      auth: (cb) => {
        fetch("/api/realtime-ticket", { cache: "no-store" })
          .then(async (response) => {
            if (response.status === 401) {
              // Session ended: stop retrying and let the page's own check send us to /login.
              stopped = true;
              socket.disconnect();
              routerRef.current.refresh();
              return cb({});
            }
            const body = response.ok
              ? ((await response.json()) as { ticket: string })
              : null;
            cb(body ? { ticket: body.ticket } : {});
          })
          .catch(() => cb({}));
      },
      reconnectionDelay: 2_000,
      reconnectionDelayMax: 15_000,
    });

    let wasLive = false;
    socket.on("connect", () => {
      setStatus("live");
      // A request that failed while the server was restarting may have marked the till offline.
      markOnline();
      // Anything that happened while we were away was missed: catch up once.
      if (wasLive) refresh();
      wasLive = true;
    });
    socket.on("disconnect", (reason) => {
      // The print dialog can pause the tab long enough for the socket to drop; that is not a kitchen outage.
      if (!printing.current) setStatus("offline");
      // A server-side disconnect isn't retried automatically by socket.io.
      if (reason === "io server disconnect" && !stopped)
        setTimeout(() => socket.connect(), 3_000);
    });
    socket.on("connect_error", () => {
      if (!printing.current) setStatus("offline");
      // A rejected ticket (middleware error) isn't retried automatically either.
      if (!socket.active && !stopped) setTimeout(() => socket.connect(), 5_000);
    });

    for (const name of events) {
      socket.on(name, (payload: Payload = {}) => {
        // The KOT printer listens on every page (components/print/kot-printer.tsx).
        if (name === "kitchen.changed")
          window.dispatchEvent(new Event(KITCHEN_CHANGED_EVENT));
        // The notification bell refreshes on any change, whatever page is open.
        window.dispatchEvent(new Event(LIVE_CHANGED_EVENT));
        const rule = ruleRef.current;
        if (!rule || !rule.events.includes(name)) return;
        if (
          name === "order.changed" &&
          rule.orderId &&
          payload.orderId &&
          payload.orderId !== rule.orderId
        )
          return;
        refresh();
      });
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onPrinting = (event: Event) => {
      printing.current = (event as CustomEvent<boolean>).detail === true;
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(PRINTING_EVENT, onPrinting);

    return () => {
      stopped = true;
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(PRINTING_EVENT, onPrinting);
      socket.disconnect();
    };
  }, []);

  // The live link dropped: find out whether the internet is gone too (Wi-Fi can stay up while it is), so the bar
  // says Offline and offers the till. A short wait skips the blips of a server restart.
  useEffect(() => {
    if (demo || status !== "offline") return;
    const id = setTimeout(() => void probe(), 5_000);
    return () => clearTimeout(id);
  }, [status]);

  // Fallback polling while the socket is down (spec §11).
  useEffect(() => {
    const rule = ruleFor(path);
    // With no internet a refresh can only fail and replace the page with the error screen.
    if (status === "live" || !rule || !outbox.online) return;
    const id = setInterval(() => router.refresh(), rule.pollMs);
    return () => clearInterval(id);
  }, [status, path, router, outbox.online]);

  const browserOffline = !demo && !outbox.online;
  const shown = browserOffline
    ? "offline"
    : outbox.pending > 0
      ? "connecting"
      : status;
  const shownLabels =
    outbox.pending > 0 && offlineLabels
      ? {
          ...labels,
          connecting: offlineLabels.syncing.replace(
            "{n}",
            String(outbox.pending),
          ),
        }
      : labels;
  return (
    <span className="inline-flex items-center gap-2">
      <LiveStatus status={shown} labels={shownLabels} dark={dark} />
      {browserOffline && offlineLabels && path !== "/kitchen" && (
        <Link
          href="/offline"
          className="inline-flex h-8 items-center rounded-md bg-amber-400 px-2.5 text-[13px] font-semibold text-zinc-900"
        >
          {offlineLabels.openTill}
        </Link>
      )}
    </span>
  );
}
