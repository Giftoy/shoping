"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({
  to = "/",
  className = "cursor-pointer rounded-xl px-3.5 py-3 text-left font-medium text-muted",
  children = "გასვლა",
}: {
  to?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await authClient.signOut();
        router.push(to as "/");
        router.refresh();
      }}
    >
      {children}
    </button>
  );
}
