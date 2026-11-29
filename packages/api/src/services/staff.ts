import { type Db, eq, inArray, schema } from "@kokrochina/db";
import type { StaffPermission } from "@kokrochina/db/schema";
import { type Actor, requireAdmin, requireAdminWrite } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { StaffInput, StaffInvite } from "../schemas";

const { user, settings } = schema;
const KEY = "staff_invites";

export type PendingInvite = {
  email: string;
  role: "staff" | "admin";
  permissions: StaffPermission[];
  invitedAt: string;
};

async function invites(db: Pick<Db, "query">): Promise<PendingInvite[]> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, KEY) });
  return Array.isArray(row?.value) ? (row.value as PendingInvite[]) : [];
}

async function saveInvites(db: Pick<Db, "insert">, list: PendingInvite[]) {
  await db
    .insert(settings)
    .values({ key: KEY, value: list })
    .onConflictDoUpdate({ target: settings.key, set: { value: list, updatedAt: new Date() } });
}

/** Team members (owner and staff) and invitations waiting for the person to register. */
export async function listStaff(db: Db, actor: Actor | null) {
  requireAdmin(actor);
  const members = await db.query.user.findMany({
    where: inArray(user.role, ["staff", "admin"]),
    columns: { id: true, name: true, email: true, role: true, permissions: true, createdAt: true },
    orderBy: (u, { asc }) => [asc(u.role), asc(u.name)],
  });
  return { members, invites: await invites(db) };
}

/**
 * Adds a team member by email. An existing account gets the role at once;
 * otherwise the invitation waits and applies when that email signs up or signs in.
 */
export async function inviteStaff(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdminWrite(actor);
  const input = StaffInvite.parse(raw);
  const permissions = input.role === "admin" ? [] : input.permissions;
  if (input.role === "staff" && permissions.length === 0)
    throw new AppError("VALIDATION", "მონიშნე მინიმუმ ერთი უფლება");
  const existing = await db.query.user.findFirst({ where: eq(user.email, input.email) });
  if (existing) {
    if (existing.id === a.userId) throw new AppError("VALIDATION", "ეს შენი ანგარიშია");
    await db.update(user).set({ role: input.role, permissions }).where(eq(user.id, existing.id));
    await audit(db, a.userId, "staff.added", "user", existing.id, {
      role: input.role,
      permissions,
    });
    return { status: "added" as const, name: existing.name };
  }
  const list = (await invites(db)).filter((i) => i.email !== input.email);
  list.push({
    email: input.email,
    role: input.role,
    permissions,
    invitedAt: new Date().toISOString(),
  });
  await saveInvites(db, list);
  await audit(db, a.userId, "staff.invited", "settings", KEY, { email: input.email });
  return { status: "invited" as const };
}

export async function updateStaff(db: Db, actor: Actor | null, userId: string, raw: unknown) {
  const a = requireAdminWrite(actor);
  const input = StaffInput.parse(raw);
  if (userId === a.userId) throw new AppError("VALIDATION", "საკუთარ უფლებებს ვერ შეცვლი");
  const permissions = input.role === "admin" ? [] : input.permissions;
  if (input.role === "staff" && permissions.length === 0)
    throw new AppError("VALIDATION", "მონიშნე მინიმუმ ერთი უფლება");
  const [u] = await db
    .update(user)
    .set({ role: input.role, permissions })
    .where(eq(user.id, userId))
    .returning({ id: user.id });
  if (!u) throw new AppError("NOT_FOUND", "მომხმარებელი ვერ მოიძებნა");
  await audit(db, a.userId, "staff.updated", "user", userId, { role: input.role, permissions });
}

/** Takes the panel away; the account stays as a normal shopper. */
export async function removeStaff(db: Db, actor: Actor | null, userId: string) {
  const a = requireAdminWrite(actor);
  if (userId === a.userId) throw new AppError("VALIDATION", "საკუთარ თავს ვერ წაშლი გუნდიდან");
  await db.update(user).set({ role: "customer", permissions: [] }).where(eq(user.id, userId));
  await db.delete(schema.session).where(eq(schema.session.userId, userId));
  await audit(db, a.userId, "staff.removed", "user", userId);
}

export async function cancelInvite(db: Db, actor: Actor | null, email: string) {
  const a = requireAdminWrite(actor);
  await saveInvites(
    db,
    (await invites(db)).filter((i) => i.email !== email.toLowerCase()),
  );
  await audit(db, a.userId, "staff.invite_cancelled", "settings", KEY, { email });
}

/** Called on sign-in and sign-up: turns a waiting invitation into a role. */
export async function applyStaffInvite(db: Db, userId: string, email: string) {
  const list = await invites(db);
  const inv = list.find((i) => i.email === email.toLowerCase());
  if (!inv) return false;
  await db
    .update(user)
    .set({ role: inv.role, permissions: inv.permissions })
    .where(eq(user.id, userId));
  await saveInvites(
    db,
    list.filter((i) => i !== inv),
  );
  await audit(db, userId, "staff.joined", "user", userId, { role: inv.role });
  return true;
}
