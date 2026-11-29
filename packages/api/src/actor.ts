import { and, type Db, eq, ne, schema } from "@kokrochina/db";
import { AppError } from "./errors";

/** Who is calling. Resolved once per request by the web layer from the session. */
export type Actor = { userId: string; role: "customer" | "seller" | "admin"; shopIds: string[] };

/**
 * Role and ban flag are read from the database on every request, never trusted from the
 * session payload, so a demotion or ban takes effect immediately.
 */
export async function loadActor(
  db: Db,
  sessionUser: { id: string } | null | undefined,
): Promise<Actor | null> {
  if (!sessionUser) return null;
  const row = await db.query.user.findFirst({
    where: eq(schema.user.id, sessionUser.id),
    columns: { id: true, role: true, banned: true },
  });
  if (!row || row.banned) return null;
  // Suspended shops lose access; pending ones may already prepare their catalogue.
  const memberships = await db
    .select({ shopId: schema.shopMembers.shopId })
    .from(schema.shopMembers)
    .innerJoin(schema.shops, eq(schema.shops.id, schema.shopMembers.shopId))
    .where(and(eq(schema.shopMembers.userId, row.id), ne(schema.shops.status, "suspended")));
  return { userId: row.id, role: row.role, shopIds: memberships.map((m) => m.shopId) };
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
