import { AppError } from "../errors";
import type { PaymentProvider } from "./provider";
import { testProvider } from "./test-provider";

/**
 * PAYMENT_PROVIDER=test (default outside production). Bank adapters ("bog", "tbc")
 * plug in here once merchant credentials exist.
 */
export function getProvider(name = process.env.PAYMENT_PROVIDER ?? "test"): PaymentProvider {
  if (name === "test") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_TEST_PAYMENTS !== "1") {
      throw new AppError("FORBIDDEN", "test payments are disabled in production");
    }
    return testProvider(
      process.env.PAYMENT_WEBHOOK_SECRET ?? "dev-webhook-secret",
      process.env.BETTER_AUTH_URL ??
        process.env.NEXT_PUBLIC_SITE_URL ??
        process.env.APP_URL ??
        "http://localhost:3000",
    );
  }
  throw new AppError("NOT_FOUND", `payment provider "${name}" is not configured`);
}

/** True when an online payment provider (bank or test bank) can be used right now. */
export function paymentsReady(): boolean {
  try {
    getProvider();
    return true;
  } catch {
    return false;
  }
}
