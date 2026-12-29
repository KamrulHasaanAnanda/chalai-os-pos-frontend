"use client";
// Client component: opens the browser print dialog for a KOT and tells the API it printed.

import { useEffect, useRef } from "react";

/** The message a KOT print frame posts to the page that opened it. */
export const KOT_DONE = "chalai:kot-printed";
/** Parent asks a loaded frame to open the print dialog (after a tap, so the POS is not blocked on send). */
export const KOT_START = "chalai:kot-print";
/** LiveSync ignores a brief disconnect while the print dialog is open. */
export const PRINTING_EVENT = "chalai:printing";

/** Tells the API (idempotent: a reprint changes nothing). Errors are ignored: the slip is already on paper. */
export function markPrinted(roundId: string, fallback: boolean) {
  return fetch(`/api/print/tickets/${encodeURIComponent(roundId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fallback }),
  }).catch(() => undefined);
}

function setPrinting(on: boolean) {
  window.dispatchEvent(new CustomEvent(PRINTING_EVENT, { detail: on }));
}

/**
 * Prints, then calls `after` once. Chrome blocks inside print() and fires afterprint; other browsers may return at
 * once or never fire it, so a timer backs the event up. The dialog can't tell print from cancel: both count.
 */
function printOnce(after: () => void) {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    window.removeEventListener("afterprint", finish);
    setPrinting(false);
    after();
  };
  setPrinting(true);
  window.addEventListener("afterprint", finish);
  window.print();
  // If print() returns immediately, keep waiting for afterprint so the dialog can stay open without racing the queue.
  setTimeout(finish, 120_000);
}

/** In a hidden frame (?frame=1): waits until the parent asks, then prints, records it, and tells the parent. */
export function KotFramePrint({
  roundId,
  fallback,
  token = false,
  autoPrint = false,
}: {
  roundId: string;
  fallback: boolean;
  token?: boolean;
  autoPrint?: boolean;
}) {
  const started = useRef(false);
  useEffect(() => {
    const run = () => {
      if (started.current) return;
      started.current = true;
      void Promise.all(Array.from(document.images, (image) => image.decode().catch(() => undefined))).then(() =>
        printOnce(() => {
          void (token ? Promise.resolve() : markPrinted(roundId, fallback)).finally(() => {
            window.parent?.postMessage({ type: KOT_DONE, roundId }, window.location.origin);
          });
        }),
      );
    };
    if (autoPrint) {
      run();
      return;
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; roundId?: string } | null;
      if (data?.type === KOT_START && data.roundId === roundId) run();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [roundId, fallback, token, autoPrint]);
  return null;
}

/** The Print button on the KOT page: a hand print. */
export function PrintKotNow({ roundId, token = false, className, children }: { roundId: string; token?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => printOnce(() => void (token ? undefined : markPrinted(roundId, false)))}>
      {children}
    </button>
  );
}
