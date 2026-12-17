import type { PaymentMethod } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const styles: Record<Exclude<PaymentMethod, "credit">, string> = {
  cash: "text-[#111827]",
  bkash: "text-[#e2136e]",
  nagad: "text-[#f15a22]",
  card: "text-blue-700",
};

/** Brand-styled labels without placeholder dots. */
export function PaymentMethodMark({ method }: { method: PaymentMethod }) {
  if (method === "credit") {
    return <span className="text-[14px] font-medium text-amber-800">Credit</span>;
  }
  const label =
    method === "bkash" ? "bKash" : method === "nagad" ? "Nagad" : method === "card" ? "Card" : "Cash";
  return <span className={cn("text-[14px] leading-none font-medium", styles[method])}>{label}</span>;
}