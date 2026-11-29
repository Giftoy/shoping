import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "რეგისტრაცია" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const seller = (await searchParams).seller === "1";
  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-3xl font-extrabold">{seller ? "გაყიდე კოკროჭინაზე" : "რეგისტრაცია"}</h1>
      <p className="mt-2 mb-6 text-muted">
        {seller
          ? "ჯერ შექმენი პირადი ანგარიში, შემდეგ მაღაზიის მონაცემებს შეავსებ."
          : "შეკვეთების ისტორია, ჩემი ტელეფონი და სწრაფი გაფორმება."}
      </p>
      <Suspense>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
