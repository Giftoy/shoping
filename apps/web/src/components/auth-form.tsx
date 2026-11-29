"use client";
import { Button } from "@kokrochina/ui";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "@/components/link";
import { authClient } from "@/lib/auth-client";

const input = "w-full rounded-xl border border-line bg-bg px-4 py-3 text-base";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "ელფოსტა ან პაროლი არასწორია",
  USER_ALREADY_EXISTS: "ამ ელფოსტით ანგარიში უკვე არსებობს",
  PASSWORD_TOO_SHORT: "პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს",
};

function safeNext(next: string | null, fallback = "/account") {
  return next?.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** `admin`: the admin panel's own entrance, without the shopper sign-up link. */
export function SignInForm({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), admin ? "/admin" : "/account");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const f = new FormData(e.currentTarget);
    const res = await authClient.signIn.email({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setPending(false);
    if (res.error) return setError(MESSAGES[res.error.code ?? ""] ?? "შესვლა ვერ მოხერხდა");
    router.push(next as "/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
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
        placeholder="პაროლი"
        className={input}
        autoComplete="current-password"
      />
      {error && (
        <p className="text-sm text-sale" role="alert">
          {error}
        </p>
      )}
      <Button variant="brand" disabled={pending}>
        {pending ? "…" : "შესვლა"}
      </Button>
      {!admin && (
        <p className="text-center text-sm text-muted">
          ახალი ხარ?{" "}
          <Link
            href={`/sign-up?next=${encodeURIComponent(next)}` as "/"}
            className="font-bold text-brand"
          >
            შექმენი ანგარიში
          </Link>
        </p>
      )}
    </form>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setError("პაროლები არ ემთხვევა");
    const phone = String(f.get("phone") ?? "").replace(/[\s()-]/g, "");
    if (phone && !/^(\+995)?5\d{8}$/.test(phone)) return setError("ტელეფონის ნომერი არასწორია");
    setPending(true);
    setError(undefined);
    const res = await authClient.signUp.email({
      name: String(f.get("name")),
      email: String(f.get("email")),
      password,
      ...(phone ? { phone } : {}),
    } as Parameters<typeof authClient.signUp.email>[0]);
    setPending(false);
    if (res.error)
      return setError(
        MESSAGES[res.error.code ?? ""] ?? res.error.message ?? "რეგისტრაცია ვერ მოხერხდა",
      );
    router.push(next as "/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <input
        name="name"
        required
        minLength={2}
        placeholder="სახელი და გვარი"
        className={input}
        autoComplete="name"
      />
      <input
        name="email"
        type="email"
        required
        placeholder="ელფოსტა"
        className={input}
        autoComplete="email"
      />
      <input
        name="phone"
        inputMode="tel"
        placeholder="ტელეფონი (5XX XX XX XX)"
        className={input}
        autoComplete="tel"
      />
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="პაროლი (მინ. 8 სიმბოლო)"
        className={input}
        autoComplete="new-password"
      />
      <input
        name="confirm"
        type="password"
        required
        minLength={8}
        placeholder="გაიმეორე პაროლი"
        className={input}
        autoComplete="new-password"
      />
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" required className="mt-0.5 size-4" />
        <span>ვეთანხმები მომსახურების პირობებს და კონფიდენციალურობის პოლიტიკას</span>
      </label>
      {error && (
        <p className="text-sm text-sale" role="alert">
          {error}
        </p>
      )}
      <Button variant="brand" disabled={pending}>
        {pending ? "…" : "ანგარიშის შექმნა"}
      </Button>
      <p className="text-center text-sm text-muted">
        უკვე გაქვს ანგარიში?{" "}
        <Link
          href={`/sign-in?next=${encodeURIComponent(next)}` as "/"}
          className="font-bold text-brand"
        >
          შესვლა
        </Link>
      </p>
    </form>
  );
}
