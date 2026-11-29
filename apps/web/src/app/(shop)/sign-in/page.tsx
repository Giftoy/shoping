import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "შესვლა" };

export default function SignInPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 text-3xl font-extrabold">შესვლა</h1>
      <Suspense>
        <SignInForm />
      </Suspense>
    </div>
  );
}
