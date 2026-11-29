/**
 * Payment provider contract. Real adapters (Bank of Georgia iPay, TBC Pay) implement
 * the same two calls, so checkout and webhooks never change when a bank is added.
 */
export type CreatePaymentInput = {
  paymentId: string;
  orderId: string;
  orderNumber: number | null;
  amount: number; // tetri
  method: "card" | "installment";
  returnUrl: string;
};

export type CreatePaymentResult = { providerRef: string; redirectUrl: string };

export type WebhookEvent = {
  providerRef: string;
  status: "paid" | "failed";
  amount: number;
  raw: unknown;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  /** Must throw on a bad signature. */
  parseWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent>;
}
