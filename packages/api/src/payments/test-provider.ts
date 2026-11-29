import { createHmac, timingSafeEqual } from "node:crypto";
import { AppError } from "../errors";
import type { PaymentProvider, WebhookEvent } from "./provider";

/**
 * Local/staging provider: "pays" on a page inside the app and calls our own webhook
 * with an HMAC signature, exactly like a bank would. Never enabled in production.
 */
export function sign(body: string, secret: string) {
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function testProvider(secret: string, baseUrl: string): PaymentProvider {
  return {
    name: "test",
    async createPayment(input) {
      const providerRef = `test_${input.paymentId}`;
      return { providerRef, redirectUrl: `${baseUrl}/pay/test/${input.paymentId}` };
    },
    async parseWebhook(rawBody, headers) {
      const got = headers.get("x-signature") ?? "";
      const want = sign(rawBody, secret);
      const ok = got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
      if (!ok) throw new AppError("BAD_SIGNATURE", "webhook signature mismatch");
      const body = JSON.parse(rawBody) as Partial<WebhookEvent>;
      if (
        typeof body.providerRef !== "string" ||
        typeof body.amount !== "number" ||
        (body.status !== "paid" && body.status !== "failed")
      ) {
        throw new AppError("VALIDATION", "bad webhook body");
      }
      return { providerRef: body.providerRef, status: body.status, amount: body.amount, raw: body };
    },
  };
}
