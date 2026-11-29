import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "შესვლა" };

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">შესვლა</h1>
      <Suspense>
        <SignInForm />
      </Suspense>
    </div>
  );
}
