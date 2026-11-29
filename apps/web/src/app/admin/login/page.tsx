import { Logo } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth-form";
import { DemoLogin } from "@/components/demo-login";
import { SignOutButton } from "@/components/sign-out";

export const metadata: Metadata = {
  title: "ადმინ პანელში შესვლა",
  robots: { index: false, follow: false },
};

/** The only entrance to the admin panel. The public site links nowhere here. */
export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const sp = await searchParams;
  return (
    <div className="grid min-h-dvh place-items-center bg-[#1d0f15] px-4 py-10">
      <div className="w-full max-w-sm rounded-[24px] bg-bg p-6 shadow-2xl">
        <div className="mb-6 text-center">
          <Logo />
          <p className="mt-1 text-muted">ადმინ პანელი</p>
        </div>
        {sp.denied ? (
          <div className="mb-4 rounded-xl bg-blush px-3.5 py-3 text-[15px] text-brand" role="alert">
            ამ ანგარიშს ადმინის უფლება არ აქვს. შედი ადმინის ელფოსტით.
            <SignOutButton
              to="/admin/login"
              className="mt-2 block cursor-pointer font-bold underline"
            >
              გასვლა და სხვა ანგარიშით შესვლა
            </SignOutButton>
          </div>
        ) : null}
        <Suspense>
          <SignInForm admin />
        </Suspense>
        <DemoLogin />
        {sp.demo === "unavailable" && (
          <p className="mt-2 text-sm text-brand" role="alert">
            დემო ანგარიში ჯერ არ არის შექმნილი. სცადე რამდენიმე წუთში.
          </p>
        )}
        <Link href="/" className="mt-6 block text-center text-sm text-muted">
          ← საიტზე დაბრუნება
        </Link>
      </div>
    </div>
  );
}
