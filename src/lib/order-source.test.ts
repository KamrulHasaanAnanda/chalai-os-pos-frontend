import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { incomingRoundTotalTaka, isWebsiteOrder, roundSourceKey } from "./order-source.ts";
import { isPaymentMethod, PAYMENT_METHODS } from "./payment-methods.ts";
import { fallbackPrintRounds, kitchenScreenSilent } from "./print-pending.ts";
import bn from "../../messages/bn.json" with { type: "json" };

describe("Bangla bill and order headers", () => {
  it("keeps পরিমাণ for quantity and uses টাকা for the money amount", () => {
    assert.equal(bn.bill.colQty, "পরিমাণ");
    assert.equal(bn.bill.amountCol, "টাকা");
    assert.notEqual(bn.bill.colQty, bn.bill.amountCol);
    assert.equal(bn.orders.colAmount, "টাকা");
  });
});

describe("website order labels", () => {
  it("uses the API source field for website rounds", () => {
    assert.equal(isWebsiteOrder({ type: "dine_in", tableLabel: "T1" }, { source: "web" }), true);
    assert.equal(roundSourceKey({ type: "pickup", tableLabel: null }, { source: "web" }), "fromWeb");
  });

  it("treats pickup and delivery as website orders even if an older API still says qr", () => {
    assert.equal(roundSourceKey({ type: "pickup", tableLabel: null }, { source: "qr" }), "fromWeb");
    assert.equal(roundSourceKey({ type: "delivery", tableLabel: null }, { source: "qr" }), "fromWeb");
  });

  it("keeps QR and till labels", () => {
    assert.equal(roundSourceKey({ type: "dine_in", tableLabel: "T1" }, { source: "qr" }), "fromQr");
    assert.equal(roundSourceKey({ type: "parcel", tableLabel: null }, { source: "pos" }), "fromPos");
  });
});

describe("incoming online totals", () => {
  it("shows the payable total after a coupon, not the dish sum", () => {
    const order = {
      type: "pickup" as const,
      tableLabel: null,
      totalTaka: 522,
      rounds: [],
    };
    const round = {
      source: "web" as const,
      items: [
        { cancelledAt: null, lineTotalTaka: 520 },
        { cancelledAt: null, lineTotalTaka: 60 },
      ],
    };
    assert.equal(incomingRoundTotalTaka(order, round), 522);
  });
});

describe("credit payments", () => {
  it("accepts credit as a POS payment method", () => {
    assert.equal(PAYMENT_METHODS.includes("credit"), true);
    assert.equal(isPaymentMethod("credit"), true);
    assert.equal(isPaymentMethod("bitcoin"), false);
  });
});

describe("kitchen printer fallback", () => {
  const pending = (kitchenSeenAt: string | null, printerFallback = true) => ({
    settings: { kotOutput: "screen", receiptWidthMm: 80, printerFallback },
    kitchenSeenAt,
    rounds: [
      {
        roundId: "r1",
        orderId: "o1",
        orderNumber: 2,
        roundNumber: 1,
        tableLabel: null,
        areaName: null,
        source: "pos",
        sentBy: "Joy",
        sentAt: "2026-12-08T06:52:00.000Z",
        note: null,
        printedAt: null,
        printedFallback: false,
        items: [],
      },
    ],
  });

  it("does not treat a recently heard kitchen screen as offline", () => {
    const now = Date.parse("2026-12-08T07:00:00.000Z");
    assert.equal(kitchenScreenSilent(pending("2026-12-08T06:59:50.000Z"), now), false);
    assert.deepEqual(fallbackPrintRounds(pending("2026-12-08T06:59:50.000Z"), now), []);
  });

  it("offers fallback rounds only after the kitchen has been silent", () => {
    const now = Date.parse("2026-12-08T07:00:00.000Z");
    assert.equal(kitchenScreenSilent(pending("2026-12-08T06:59:00.000Z"), now), true);
    assert.equal(fallbackPrintRounds(pending(null), now).length, 1);
  });
});
