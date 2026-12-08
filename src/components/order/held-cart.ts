"use client";
// Unsent dishes are held on this till, per order, so a cashier can leave a bill, serve someone else and come back to it.

import { useSyncExternalStore } from "react";

export type Held<Line> = { lines: Line[]; requestId: string };

const PREFIX = "chalai-pos-cart:";
const EVENT = "chalai-pos-cart";
// Used as well as localStorage, so the cart still works where storage is blocked or full.
const memory = new Map<string, string>();

function read(orderId: string): string {
  const kept = memory.get(orderId);
  if (kept !== undefined) return kept;
  try {
    return localStorage.getItem(PREFIX + orderId) ?? "";
  } catch {
    return "";
  }
}

function parse<Line>(raw: string): Held<Line> {
  try {
    const held = JSON.parse(raw) as Held<Line>;
    if (Array.isArray(held.lines) && typeof held.requestId === "string") return held;
  } catch {
    // Nothing held, or something unreadable: start empty.
  }
  return { lines: [], requestId: "" };
}

function subscribe(onChange: () => void) {
  // Another tab changed it: forget our copy and read theirs.
  const other = (e: StorageEvent) => {
    if (!e.key?.startsWith(PREFIX)) return;
    memory.delete(e.key.slice(PREFIX.length));
    onChange();
  };
  window.addEventListener("storage", other);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", other);
    window.removeEventListener(EVENT, onChange);
  };
}

/** The held cart and how to change it. Each change gets the request id given, which is kept with the lines. */
export function useHeldCart<Line>(orderId: string) {
  const raw = useSyncExternalStore(subscribe, () => read(orderId), () => "");
  const change = (update: (current: Line[]) => Line[], requestId: string) => {
    const lines = update(parse<Line>(read(orderId)).lines);
    const next = lines.length ? JSON.stringify({ lines, requestId }) : "";
    memory.set(orderId, next);
    try {
      if (next) localStorage.setItem(PREFIX + orderId, next);
      else localStorage.removeItem(PREFIX + orderId);
    } catch {
      // Held in memory only.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { ...parse<Line>(raw), change };
}
