"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  createCouponAction,
  removeCouponAction,
  updateCouponAction,
} from "@/actions/manage";
import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/app/empty-state";
import type { ManageCoupon } from "@/lib/api/types";
import { formatTaka } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ManageCouponsView({ coupons }: { coupons: ManageCoupon[] }) {
  const t = useTranslations("manageCoupons");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  function refresh() {
    router.refresh();
  }

  function add() {
    setError(null);
    const pct = Number(percent);
    if (!code.trim() || !Number.isFinite(pct) || pct <= 0) {
      setError(t("invalid"));
      return;
    }
    start(async () => {
      const result = await createCouponAction({
        code: code.trim().toUpperCase(),
        kind: "percent",
        percent: pct,
        active: true,
      });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setCode("");
      refresh();
    });
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <header className="mb-5 border-b border-zinc-200 pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-zinc-900">
          {t("title")}
        </h1>
        <p className="mt-1 text-[13.5px] text-zinc-500">{t("lead")}</p>
      </header>

      <form
        className="mb-3.5 border-b border-zinc-200 pb-5"
        onSubmit={(ev) => {
          ev.preventDefault();
          add();
        }}
      >
        <p className="text-[11px] font-semibold tracking-[0.12em] text-zinc-400 uppercase">
          {t("addTitle")}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={code}
            onChange={(ev) => setCode(ev.target.value.toUpperCase())}
            placeholder={t("codePlaceholder")}
            maxLength={20}
            aria-label={t("codePlaceholder")}
            className="h-10 flex-1 rounded-md border border-zinc-300 bg-white px-3 font-mono text-[14px] uppercase tracking-wide text-zinc-900 outline-none placeholder:normal-case placeholder:tracking-normal focus:border-zinc-500"
          />
          <div className="relative w-full sm:w-24">
            <input
              value={percent}
              onChange={(ev) => setPercent(ev.target.value)}
              inputMode="decimal"
              aria-label="%"
              className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 pr-7 text-[14px] tabular-nums outline-none focus:border-zinc-500"
            />
            <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[12px] text-zinc-400">
              %
            </span>
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-4 text-[13.5px] font-medium text-white disabled:opacity-50"
          >
            <Icon name="plus" className="size-3.5" />
            {t("add")}
          </button>
        </div>
        {error && (
          <p className="mt-2 text-[13px] text-red-600" role="alert">
            {error}
          </p>
        )}
      </form>

      {coupons.length === 0 ? (
        <EmptyState
          icon="coupon"
          title={t("empty")}
          body={t("emptyBody")}
          className="border border-dashed border-zinc-300 bg-transparent py-14"
        />
      ) : (
        <ul className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
          {coupons.map((c) => {
            const armed = confirmId === c.id;
            return (
              <li
                key={c.id}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border border-[#ececef] p-4 shadow-xs transition-[transform,box-shadow] duration-150",
                  "hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-16px_rgba(16,16,20,.25)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  c.active ? "bg-white" : "bg-[#fbfbfb]",
                )}
              >
                <span aria-hidden className={cn("absolute inset-x-0 top-0 h-[3px]", c.active ? "bg-[#e2531f]" : "bg-zinc-200")} />
                <div className="flex items-baseline gap-1.5 pr-14">
                  <span className={cn("text-[32px] leading-none font-extrabold tracking-[-.03em] tabular-nums", c.active ? "text-zinc-900" : "text-zinc-400")}>
                    {c.kind === "percent" ? `${c.percent ?? 0}%` : formatTaka(c.amountTaka ?? 0)}
                  </span>
                  <span className={cn("text-[12px] font-semibold tracking-[.12em] uppercase", c.active ? "text-[#e2531f]" : "text-zinc-400")}>
                    {t("offWord")}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={c.active}
                  aria-label={t("toggle", { code: c.code })}
                  title={c.active ? t("turnOff") : t("turnOn")}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await updateCouponAction(c.id, { active: !c.active });
                      refresh();
                    })
                  }
                  className={cn(
                    "absolute top-4 right-4 block h-6 w-[42px] rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50",
                    c.active ? "bg-[#e2531f]" : "bg-zinc-200 hover:bg-zinc-300",
                  )}
                >
                  <span aria-hidden className={cn("absolute top-[3px] left-[3px] size-[18px] rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none", c.active && "translate-x-[18px]")} />
                </button>
                <p className="mt-2.5 inline-block rounded-lg border border-dashed border-[#d9d9de] bg-[#f6f6f8] px-2.5 py-1 font-mono text-[14px] font-semibold tracking-[.1em] text-zinc-900">
                  {c.code}
                </p>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <p className="text-[12.5px] text-zinc-500">{t("uses", { n: c.uses })}</p>
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={armed ? t("confirmRemove") : t("remove")}
                    title={armed ? t("confirmRemove") : t("remove")}
                    onClick={() => {
                      if (!armed) {
                        setConfirmId(c.id);
                        setTimeout(() => setConfirmId((cur) => (cur === c.id ? null : cur)), 4000);
                        return;
                      }
                      setConfirmId(null);
                      start(async () => {
                        await removeCouponAction(c.id);
                        refresh();
                      });
                    }}
                    onBlur={() => setConfirmId((cur) => (cur === c.id ? null : cur))}
                    className={cn(
                      "flex size-[30px] shrink-0 items-center justify-center rounded-lg transition-[opacity,background-color,color] focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:outline-none disabled:opacity-50",
                      "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
                      armed ? "bg-red-600 text-white opacity-100" : "text-zinc-400 hover:bg-red-50 hover:text-red-600",
                    )}
                  >
                    <Icon name={armed ? "check" : "trash"} className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
