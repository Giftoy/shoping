import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth-form";
import { DemoLogin } from "@/components/demo-login";

export const metadata: Metadata = { title: "შესვლა" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const demoUnavailable = (await searchParams).demo === "unavailable";
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-3xl font-extrabold">შესვლა</h1>
      <Suspense>
        <SignInForm />
      </Suspense>
      <DemoLogin />
      {demoUnavailable && (
        <p className="mt-2 text-sm text-brand" role="alert">
          დემო ანგარიში ჯერ არ არის შექმნილი. სცადე რამდენიმე წუთში.
        </p>
      )}
    </div>
  );
}
