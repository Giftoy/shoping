import { type Db, eq, schema } from "@kokrochina/db";
import { AppError } from "./errors";

/** Who is calling. Resolved once per request by the web layer from the session. */
export type Actor = {
  userId: string;
  role: "customer" | "admin";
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
    columns: { id: true, role: true, banned: true },
  });
  if (!row || row.banned) return null;
  return { userId: row.id, role: row.role, readOnly: row.id === DEMO_VIEWER_ID };
}

export function requireUser(actor: Actor | null): Actor {
  if (!actor) throw new AppError("UNAUTHORIZED", "საჭიროა ავტორიზაცია");
  return actor;
}

/** The store owner and staff: everything behind /admin. */
export function requireAdmin(actor: Actor | null): Actor {
  const a = requireUser(actor);
  if (a.role !== "admin") throw new AppError("FORBIDDEN", "მხოლოდ ადმინისტრატორისთვის");
  return a;
}

/** Admin actions that change data. The read-only demo admin is refused. */
export function requireAdminWrite(actor: Actor | null): Actor {
  const a = requireAdmin(actor);
  if (a.readOnly) throw new AppError("FORBIDDEN", "დემო რეჟიმში ცვლილებები არ ინახება");
  return a;
}
