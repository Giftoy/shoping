"use client";
import { Button } from "@kokrochina/ui";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";

function SignInForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/";
  const [mode, setMode] = useState<"in" | "up">("in");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const res =
      mode === "in"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(f.get("name") || email) });
    setPending(false);
    if (res.error) return setError(res.error.message ?? "შეცდომა");
    router.push(next.startsWith("/") ? (next as "/") : "/");
    router.refresh();
  }

  const input = "w-full rounded-xl border border-line bg-bg px-4 py-3";
  return (
    <form onSubmit={onSubmit} className="mx-auto grid max-w-sm gap-3 py-16">
      <h1 className="text-3xl font-extrabold">{mode === "in" ? "შესვლა" : "რეგისტრაცია"}</h1>
      {mode === "up" && (
        <input name="name" placeholder="სახელი" className={input} autoComplete="name" />
      )}
      <input
        name="email"
        type="email"
        required
        placeholder="ელფოსტა"
        className={input}
        autoComplete="email"
      />
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="პაროლი"
        className={input}
        autoComplete={mode === "in" ? "current-password" : "new-password"}
      />
      {error && (
        <p className="text-sm text-brand" role="alert">
          {error}
        </p>
      )}
      <Button variant="brand" disabled={pending}>
        {pending ? "…" : mode === "in" ? "შესვლა" : "შექმნა"}
      </Button>
      <button
        type="button"
        className="cursor-pointer text-sm text-muted underline"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
      >
        {mode === "in" ? "ახალი ხარ? დარეგისტრირდი" : "უკვე გაქვს ანგარიში? შედი"}
      </button>
    </form>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
