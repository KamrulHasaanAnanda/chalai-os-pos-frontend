"use client";
// Client component: the toppings for a dish (burgers, smashers…), picked before it goes on the order. Each topping
// is charged at its own menu price (lib/modifiers.ts). A bottom sheet on phones, a small dialog on tablets.

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MenuItem } from "@/lib/api/types";
import { titleCaseLabel } from "@/lib/bill-display";
import { formatTaka } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCart } from "./cart";

export function ToppingSheet() {
  const { sheetFor, closeSheet } = useCart();
  return (
    <Dialog open={sheetFor !== null} onOpenChange={(open) => !open && closeSheet()}>
      <DialogContent
        className={cn(
          // Phones: docked to the bottom, full width.
          "max-sm:top-auto max-sm:bottom-0 max-sm:max-h-[85dvh] max-sm:max-w-full max-sm:translate-y-0 max-sm:overflow-y-auto max-sm:rounded-b-none",
        )}
      >
        {/* Keyed per dish so the ticks and note start empty each time. */}
        {sheetFor && <Picker key={sheetFor.id} item={sheetFor} />}
      </DialogContent>
    </Dialog>
  );
}

function Picker({ item }: { item: MenuItem }) {
  const t = useTranslations("picker");
  const { modifiers, categoryOf, add, closeSheet } = useCart();
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const category = categoryOf.get(item.id);
  const toppings = category ? modifiers.toppingsFor(item, category) : [];
  const name = titleCaseLabel(item.name);
  const total =
    item.priceTaka + toppings.filter((x) => picked.includes(x.id)).reduce((sum, x) => sum + x.priceTaka, 0);

  const confirm = (ids: string[]) => {
    add(item.id, ids, note);
    closeSheet();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        confirm(picked);
      }}
      className="grid gap-4"
    >
      <DialogHeader>
        <DialogTitle>{t("toppingsTitle", { name })}</DialogTitle>
        <DialogDescription>{t("toppingsLead")}</DialogDescription>
      </DialogHeader>

      <fieldset className="grid gap-1.5">
        <legend className="sr-only">{t("toppingsTitle", { name })}</legend>
        {toppings.map((x) => {
          const on = picked.includes(x.id);
          return (
            <label
              key={x.id}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-[#e5e7eb] px-3 text-[13.5px] transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-select/30",
                on ? "border-[#111827] bg-gray-50" : "hover:bg-gray-50",
                !x.isAvailable && "cursor-not-allowed opacity-50",
              )}
            >
              <input
                type="checkbox"
                checked={on}
                disabled={!x.isAvailable}
                onChange={() => setPicked(on ? picked.filter((p) => p !== x.id) : [...picked, x.id])}
                className="size-5 accent-[var(--select)]"
              />
              <span className="min-w-0 flex-1 font-medium">{titleCaseLabel(x.name)}</span>
              <span className="text-muted-foreground tabular-nums">
                {x.isAvailable ? `+${formatTaka(x.priceTaka)}` : t("soldOut")}
              </span>
            </label>
          );
        })}
      </fieldset>

      <label className="grid gap-1.5">
        {t("itemNote")}
        <input
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("toppingsNotePlaceholder")}
          className="px-3"
        />
      </label>

      <DialogFooter>
        <Button type="button" variant="outline" size="dialog" onClick={() => confirm([])}>
          {t("noToppings")}
        </Button>
        <Button type="submit" size="dialog">
          {t("addWithTotal", { total: formatTaka(total) })}
        </Button>
      </DialogFooter>
    </form>
  );
}
