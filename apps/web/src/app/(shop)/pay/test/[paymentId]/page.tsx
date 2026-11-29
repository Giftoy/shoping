import { formatGel } from "@kokrochina/core";
import { eq, getDb, schema } from "@kokrochina/db";
import { Button } from "@kokrochina/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { simulateTestPayment } from "@/server/checkout-actions";

export const metadata: Metadata = { title: "სატესტო გადახდა", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Stand-in for the bank's payment page while no real provider is configured. */
export default async function TestPaymentPage({ params }: PageProps<"/pay/test/[paymentId]">) {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_TEST_PAYMENTS !== "1") notFound();
  const { paymentId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(paymentId)) notFound();
  const payment = await getDb().query.payments.findFirst({
    where: eq(schema.payments.id, paymentId),
  });
  if (payment?.status !== "pending") notFound();

  return (
    <div className="wrap max-w-md py-16 text-center">
      <p className="rounded-full bg-sun px-3 py-1 text-sm font-bold text-[#1d0f15]">
        სატესტო რეჟიმი: ფული არ ჩამოიჭრება
      </p>
      <h1 className="mt-6 text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">გადახდა</h1>
      <p className="mt-2 text-4xl font-extrabold">{formatGel(payment.amount)}</p>
      <div className="mt-8 grid gap-3">
        <form action={simulateTestPayment.bind(null, payment.id, "paid")}>
          <Button variant="brand" className="w-full">
            გადახდა წარმატებით
          </Button>
        </form>
        <form action={simulateTestPayment.bind(null, payment.id, "failed")}>
          <Button variant="outline" className="w-full">
            გადახდა ვერ მოხერხდა
          </Button>
        </form>
      </div>
    </div>
  );
}
