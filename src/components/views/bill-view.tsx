import Link from "next/link";
import { useTranslations } from "next-intl";
import { CouponBox } from "@/components/coupon-box";
import { BillAdjustmentsBar } from "@/components/bill/bill-adjustments-bar";
import { BillCustomerRow } from "@/components/bill/bill-customer-row";
import { BillHeaderMenu } from "@/components/bill/bill-header-menu";
import { BillSuccessPanel } from "@/components/bill/bill-success-panel";
import { FullScreenButton } from "@/components/bill/full-screen-button";
import { Icon } from "@/components/icons";
import { OrderTotals } from "@/components/order-totals";
import { Notice } from "@/components/app/field";
import { PAY_FORM_ID, PaymentForm } from "@/components/payment-form";
import type { Order, User } from "@/lib/api/types";
import { billDetailLines } from "@/lib/bill-display";
import type { ErrorReader } from "@/lib/error-reader";
import { formatTaka, formatTime } from "@/lib/format";
import { orderHref } from "@/lib/paths";
import { tokenKind } from "@/lib/token-label";
import { cn } from "@/lib/utils";

const panel =
  "flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#e5e7eb] bg-card";

export function BillView({
  order,
  user,
  timeZone: tz,
  creditEnabled = false,
  error,
  changeTaka = 0,
}: {
  order: Order;
  user: User;
  timeZone: string;
  creditEnabled?: boolean;
  error: ErrorReader;
  /** Last cash payment change (success UI). */
  changeTaka?: number;
}) {
  const t = useTranslations("bill");
  const tOrder = useTranslations("order");
  const open = order.status === "open";
  const paid = order.status === "paid";
  const pendingRounds = order.rounds.filter((r) => r.status === "pending_approval").length;
  const lines = billDetailLines(order);
  const waiter = order.rounds.find((r) => r.createdBy)?.createdBy?.name ?? user.name;
  const payable = open && order.dueTaka > 0;
  const canGiveCredit =
    creditEnabled &&
    (user.role === "owner" || user.role === "manager" || Boolean(user.permissions?.credit));
  const tableTitle = order.tableLabel
    ? tOrder("table", { table: order.tableLabel })
    : order.tokenNo
      ? tOrder(tokenKind(order.type), { token: order.tokenNo })
      : tOrder("takeaway");

  const metaParts = [
    order.areaName,
    tOrder("number", { number: order.number }),
    t("openedAt", { time: formatTime(order.openedAt, tz) }),
    waiter ? t("servedByMeta", { name: waiter }) : null,
  ].filter(Boolean);

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 text-[#111827] lg:-mt-2 lg:-mb-6 lg:h-[calc(100dvh-96px)] lg:min-h-0 lg:flex-row [main:has(&)]:bg-[#f4f5f7] [:root:fullscreen_&]:fixed [:root:fullscreen_&]:inset-0 [:root:fullscreen_&]:z-40 [:root:fullscreen_&]:m-0 [:root:fullscreen_&]:h-dvh [:root:fullscreen_&]:max-w-none [:root:fullscreen_&]:overflow-y-auto [:root:fullscreen_&]:bg-[#f4f5f7] [:root:fullscreen_&]:p-4 [&_.font-black]:font-medium [&_.font-bold]:font-medium [&_.font-semibold]:font-medium">
      <section aria-labelledby="bill-items" className={cn(panel, "lg:w-[45%] lg:flex-1")}>
        <header className="shrink-0 border-b border-[#e5e7eb] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Link
              href={orderHref(order.id)}
              className="-ml-1 inline-flex min-h-10 items-center gap-0.5 rounded-md px-1.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-orange-500/25"
            >
              <Icon name="back" className="size-4" />
              {t("backToOrder")}
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <BillHeaderMenu orderId={order.id} />
              <FullScreenButton />
            </div>
          </div>
          <h1 id="bill-items" className="mt-1 text-[22px] font-medium tracking-tight">
            {t("heading", { table: tableTitle })}
          </h1>
          <p className="max-w-full text-[13px] leading-snug text-pretty text-gray-500">
            {metaParts.join(" · ")}
          </p>
        </header>

        {payable ? <BillCustomerRow order={order} payable /> : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
          {error.general ? <Notice className="mb-3">{error.general}</Notice> : null}
          {!open && !paid ? (
            <Notice className="mb-3" tone="error">
              {t("cancelledOrder")}
            </Notice>
          ) : null}
          {open && pendingRounds > 0 ? (
            <Notice className="mb-3" tone="info">
              {t("pendingRounds")}{" "}
              <Link href={orderHref(order.id)} className="font-medium underline">
                {t("goApprove")}
              </Link>
            </Notice>
          ) : null}

          {lines.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-muted-foreground">{t("noItems")}</p>
          ) : (
            <table className="w-full text-[13.5px] text-[#111827]">
              <thead className="sticky top-0 z-[1] bg-card">
                <tr className="border-b border-[#e5e7eb] text-[12.5px] text-gray-500">
                  <th scope="col" className="w-10 py-2 text-left font-normal">
                    {t("colQty")}
                  </th>
                  <th scope="col" className="py-2 text-left font-normal">
                    {t("colItem")}
                  </th>
                  <th scope="col" className="w-24 py-2 text-right font-normal">
                    {t("amountCol")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f2]">
                {lines.map((line) => (
                  <tr key={line.key}>
                    <td className="py-2.5 align-top text-gray-500 tabular-nums">{line.quantity}×</td>
                    <td className="py-2.5 pr-2 align-top [overflow-wrap:anywhere]">
                      <span className="block">
                        {line.variant ? `${line.title} – ${line.variant}` : line.title}
                      </span>
                      {line.quantity > 1 ? (
                        <span className="block text-[12.5px] text-gray-500 tabular-nums">
                          {t("lineUnitQty", {
                            price: formatTaka(line.unitPriceTaka),
                            qty: line.quantity,
                          })}
                        </span>
                      ) : null}
                      {line.note ? (
                        <span className="mt-0.5 block text-[12.5px] text-gray-500">{line.note}</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 text-right align-top tabular-nums">
                      {formatTaka(line.totalTaka)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {open && lines.length > 0 ? (
          <BillAdjustmentsBar
            order={order}
            user={user}
            couponBox={<CouponBox order={order} error={error} back="bill" />}
            couponError={error.forForm("coupon")}
            discountError={error.forForm("discount")}
          />
        ) : null}

        <footer className="shrink-0 border-t border-[#e5e7eb] px-4 py-2 sm:px-5 [&_dl_.border-t-2]:border-t [&_dl_.border-t-2_dd]:text-[18px]">
          <OrderTotals order={order} compact billSummary />
        </footer>
      </section>

      <section
        aria-label={t("payments")}
        id="payment"
        className={cn(panel, "lg:w-[55%] lg:flex-[1.22]")}
      >
        {open && error.forForm("payment") ? (
          <p role="alert" className="mx-4 mt-4 rounded-lg bg-red-50 px-3 py-2 text-[13.5px] text-red-700 ring-1 ring-red-200">
            {error.forForm("payment")}
          </p>
        ) : null}

        {paid ? (
          <BillSuccessPanel order={order} changeTaka={changeTaka} />
        ) : payable ? (
          <PaymentForm
            orderId={order.id}
            dueTaka={order.dueTaka}
            paidTaka={order.paidTaka}
            totalTaka={order.totalTaka}
            items={lines.map((l) => ({ id: l.key, name: l.variant ? `${l.title} · ${l.variant}` : l.title, quantity: l.quantity }))}
            credit={canGiveCredit ? { customerName: order.customer?.name ?? null } : null}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-[14px] text-muted-foreground">
            {open && lines.length === 0 ? t("nothingToPay") : t("allPaid")}
          </div>
        )}
      </section>
    </div>
  );
}