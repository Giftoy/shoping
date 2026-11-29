import "server-only";
import { cookies } from "next/headers";

/** Guests see orders they placed from this browser (ids kept in an httpOnly cookie). */
const COOKIE = "kk_orders";

export async function guestOrderIds(): Promise<string[]> {
  const raw = (await cookies()).get(COOKIE)?.value ?? "";
  return raw.split(",").filter((id) => /^[0-9a-f-]{36}$/.test(id));
}

export async function rememberGuestOrder(id: string) {
  const ids = [id, ...(await guestOrderIds()).filter((x) => x !== id)].slice(0, 20);
  (await cookies()).set(COOKIE, ids.join(","), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
}
