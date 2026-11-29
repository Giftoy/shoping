import { type Db, eq, schema } from "@kokrochina/db";
import { AppError } from "./errors";

/** Who is calling. Resolved once per request by the web layer from the session. */
export type Actor = { userId: string; role: "customer" | "seller" | "admin"; shopIds: string[] };

export async function loadActor(
  db: Db,
  user: { id: string; role?: string | null } | null | undefined,
): Promise<Actor | null> {
  if (!user) return null;
  const memberships = await db
    .select({ shopId: schema.shopMembers.shopId })
    .from(schema.shopMembers)
    .where(eq(schema.shopMembers.userId, user.id));
  const role = user.role === "admin" || user.role === "seller" ? user.role : "customer";
  return { userId: user.id, role, shopIds: memberships.map((m) => m.shopId) };
}

export function requireUser(actor: Actor | null): Actor {
  if (!actor) throw new AppError("UNAUTHORIZED", "საჭიროა ავტორიზაცია");
  return actor;
}

/** Sellers act only on their own shops; admins on any. */
export function requireShop(actor: Actor | null, shopId: string): Actor {
  const a = requireUser(actor);
  if (a.role === "admin" || a.shopIds.includes(shopId)) return a;
  throw new AppError("FORBIDDEN", "ამ მაღაზიაზე წვდომა არ გაქვს");
}

export function requireAdmin(actor: Actor | null): Actor {
  const a = requireUser(actor);
  if (a.role !== "admin") throw new AppError("FORBIDDEN", "მხოლოდ ადმინისტრატორისთვის");
  return a;
}
