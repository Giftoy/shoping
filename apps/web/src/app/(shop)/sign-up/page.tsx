import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "რეგისტრაცია" };

export default function SignUpPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">რეგისტრაცია</h1>
      <p className="mt-2 mb-6 text-muted">შეკვეთების ისტორია, ჩემი ტელეფონი და სწრაფი გაფორმება.</p>
      <Suspense>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
