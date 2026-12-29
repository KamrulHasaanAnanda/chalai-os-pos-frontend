import type { PaymentMethod } from "@/lib/api/types";

/** Methods the POS payment form may send. Credit (বাকি) is included when the restaurant has it on. */
export const PAYMENT_METHODS: PaymentMethod[] = ["cash", "bkash", "nagad", "card", "credit"];

export const isPaymentMethod = (value: string): value is PaymentMethod =>
  (PAYMENT_METHODS as string[]).includes(value);
