"use client";
// Client component: the POS's KOT print queue. Automatic tickets (after send/approve, or the kitchen-printer fallback)
// wait on a non-blocking bar so the browser print dialog never freezes the till. A hand print still opens the dialog
// at once. Fallback rounds are offered only while the API says the kitchen screen has been silent.

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { KOT_DONE, KOT_START } from "@/components/print/kot-print";
import type { PrintPending } from "@/lib/api/types";
import { fallbackPrintRounds } from "@/lib/print-pending";

const PRINT_EVENT = "chalai:print-kot";
/** Sent by LiveSync when the server says `kitchen.changed`. */
export const KITCHEN_CHANGED_EVENT = "chalai:kitchen-changed";
const POLL_MS = 15_000;
/** A frame that never answers (dialog left open, page error) stops holding the queue after this. */
const FRAME_TIMEOUT_MS = 120_000;

type Job = { roundId: string; fallback: boolean; token?: boolean; prompt?: boolean };

export type KotPrinterLabels = {
  printing: string;
  print: string;
  skip: string;
  ready: string;
  fallback: string;
};

/** Asks this page's KOT printer to print a round. `prompt` waits for a tap so Send never opens the dialog. */
export function requestKotPrint(roundId: string, opts?: { prompt?: boolean }) {
  window.dispatchEvent(new CustomEvent<Job>(PRINT_EVENT, { detail: { roundId, fallback: false, prompt: opts?.prompt } }));
}

export function PrintKotButton({ roundId, className, children }: { roundId: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => requestKotPrint(roundId)}>
      {children}
    </button>
  );
}

/** Prints only the customer's token for a round. */
export function PrintTokenButton({ roundId, className, children }: { roundId: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent<Job>(PRINT_EVENT, { detail: { roundId, fallback: false, token: true } }))}>
      {children}
    </button>
  );
}

export function KotPrinter({ fallback, labels }: { fallback: boolean; labels: KotPrinterLabels }) {
  const [current, setCurrent] = useState<Job | null>(null);
  const [printing, setPrinting] = useState(false);
  const queue = useRef<Job[]>([]);
  const busy = useRef<Job | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  /** Fallback rounds already tried on this device: a failed or cancelled print is not retried in a loop. */
  const triedFallback = useRef(new Set<string>());
  const searchParams = useSearchParams();

  const next = useCallback(() => {
    busy.current = queue.current.shift() ?? null;
    setPrinting(false);
    setCurrent(busy.current);
  }, []);

  const enqueue = useCallback(
    (job: Job) => {
      if (job.fallback) {
        if (triedFallback.current.has(job.roundId)) return;
        triedFallback.current.add(job.roundId);
      }
      const same = (j: Job | null) => j?.roundId === job.roundId && !j.token === !job.token;
      const waiting = same(busy.current) || queue.current.some(same);
      if (waiting) return;
      queue.current.push(job);
      if (!busy.current) next();
    },
    [next],
  );

  // Hand prints from buttons on the page.
  useEffect(() => {
    const onPrint = (event: Event) => enqueue((event as CustomEvent<Job>).detail);
    window.addEventListener(PRINT_EVENT, onPrint);
    return () => window.removeEventListener(PRINT_EVENT, onPrint);
  }, [enqueue]);

  // A round the server action just sent or approved (?print=<roundId>). Prompt instead of opening the dialog, so
  // Send to kitchen never freezes the POS. The param is removed so a reload or Back doesn't offer it again.
  const printParam = searchParams.get("print");
  useEffect(() => {
    if (!printParam) return;
    enqueue({ roundId: printParam, fallback: false, prompt: true });
    const url = new URL(window.location.href);
    url.searchParams.delete("print");
    window.history.replaceState(window.history.state, "", url);
  }, [printParam, enqueue]);

  // The frame says it printed (or the dialog closed).
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; roundId?: string } | null;
      if (data?.type === KOT_DONE && data.roundId === busy.current?.roundId) next();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [next]);

  useEffect(() => {
    if (!current || (current.prompt && !printing)) return;
    const id = setTimeout(next, FRAME_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [current, printing, next]);

  // The fallback: ask the API what the silent kitchen hasn't picked up.
  useEffect(() => {
    if (!fallback) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async () => {
      try {
        const response = await fetch("/api/print/pending", { cache: "no-store" });
        if (!response.ok) return;
        const pending = (await response.json()) as PrintPending;
        for (const round of fallbackPrintRounds(pending)) enqueue({ roundId: round.roundId, fallback: true, prompt: true });
      } catch {
        // Offline: the next poll tries again.
      }
    };
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void check(), 500);
    };
    soon();
    const poll = setInterval(() => void check(), POLL_MS);
    window.addEventListener(KITCHEN_CHANGED_EVENT, soon);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener(KITCHEN_CHANGED_EVENT, soon);
    };
  }, [fallback, enqueue]);

  const askFrameToPrint = () => {
    if (!current) return;
    frameRef.current?.contentWindow?.postMessage({ type: KOT_START, roundId: current.roundId }, window.location.origin);
  };

  const startPrint = () => {
    if (!current) return;
    setPrinting(true);
    askFrameToPrint();
  };

  if (!current) return null;
  const auto = current.prompt === true && !printing;
  const src = `/kot/${encodeURIComponent(current.roundId)}?frame=1${current.fallback ? "&fallback=1" : ""}${current.token ? "&token=1" : ""}${current.prompt ? "" : "&autoprint=1"}`;
  return (
    <>
      <iframe
        ref={frameRef}
        key={`${current.roundId}-${current.token ? "token" : "kot"}`}
        src={src}
        title={labels.printing}
        aria-hidden
        tabIndex={-1}
        onLoad={() => {
          if (printing) askFrameToPrint();
        }}
        className="pointer-events-none fixed top-0 -left-[10000px] h-[800px] w-[420px] border-0"
      />
      {auto ? (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-2 rounded-xl bg-zinc-900 px-3 py-2 text-[13px] font-medium text-white shadow-lg print:hidden"
        >
          <p className="min-w-0 flex-1">{current.fallback ? labels.fallback : labels.ready}</p>
          <button type="button" onClick={startPrint} className="h-9 shrink-0 rounded-lg bg-white px-3 text-[13px] font-medium text-zinc-900">
            {labels.print}
          </button>
          <button type="button" onClick={next} className="h-9 shrink-0 rounded-lg px-2 text-[13px] text-zinc-300 hover:text-white">
            {labels.skip}
          </button>
        </div>
      ) : (
        <p
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-zinc-900 px-4 py-2 text-[13px] font-semibold text-white shadow-lg print:hidden"
        >
          {labels.printing}
        </p>
      )}
    </>
  );
}
