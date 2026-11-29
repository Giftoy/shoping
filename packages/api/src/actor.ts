import { type Db, eq, schema } from "@kokrochina/db";
import type { StaffPermission } from "@kokrochina/db/schema";
import { AppError } from "./errors";

/** Who is calling. Resolved once per request by the web layer from the session. */
export type Actor = {
  userId: string;
  role: "customer" | "staff" | "admin";
  /** Staff only: admin areas they may use. */
  permissions?: StaffPermission[];
  /** The public demo admin: may look at everything, may change nothing. */
  readOnly?: boolean;
};

/** Id of the public demo admin created by the demo seed. */
export const DEMO_VIEWER_ID = "demo-viewer";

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
    columns: { id: true, role: true, banned: true, permissions: true },
  });
  if (!row || row.banned) return null;
  return {
    userId: row.id,
    role: row.role,
    permissions: row.role === "staff" ? row.permissions : undefined,
    readOnly: row.id === DEMO_VIEWER_ID,
  };
}

export function requireUser(actor: Actor | null): Actor {
  if (!actor) throw new AppError("UNAUTHORIZED", "საჭიროა ავტორიზაცია");
  return actor;
}

/** True when the actor may use this admin area. Without an area: the owner only. */
export function can(actor: Actor | null, area?: StaffPermission | "panel"): boolean {
  if (!actor) return false;
  if (actor.role === "admin") return true;
  if (actor.role !== "staff" || !area) return false;
  return area === "panel" || (actor.permissions ?? []).includes(area);
}

/**
 * The admin panel. `area` lets staff in when they have that permission;
 * without it only the owner (admin role) passes.
 */
export function requireAdmin(actor: Actor | null, area?: StaffPermission | "panel"): Actor {
  const a = requireUser(actor);
  if (!can(a, area)) throw new AppError("FORBIDDEN", "ამის უფლება არ გაქვს");
  return a;
}

/** Admin actions that change data. The read-only demo admin is refused. */
export function requireAdminWrite(actor: Actor | null, area?: StaffPermission): Actor {
  const a = requireAdmin(actor, area);
  if (a.readOnly) throw new AppError("FORBIDDEN", "დემო რეჟიმში ცვლილებები არ ინახება");
  return a;
}
