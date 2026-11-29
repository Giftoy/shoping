import {
  adminListOrders,
  adminListUsers,
  applyStaffInvite,
  can,
  DEFAULT_SHOP,
  inviteStaff,
  listStaff,
  loadActor,
  removeStaff,
  updateShopSettings,
  updateStaff,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, customer, db, hasDb, reseed } from "./helpers";

describe.skipIf(!hasDb)("staff", () => {
  beforeEach(async () => {
    await reseed();
    await db.delete(schema.settings).where(eq(schema.settings.key, "staff_invites"));
  });

  it("owner adds an existing account as staff with limited rights, then removes it", async () => {
    await db.delete(schema.user).where(eq(schema.user.id, "worker-1"));
    const [c] = await db
      .insert(schema.user)
      .values({ id: "worker-1", name: "ნიკა", email: "nika@example.ge" })
      .returning();
    if (!c) throw new Error("no user");
    await expect(
      inviteStaff(db, customer, { email: c.email, role: "staff", permissions: ["orders"] }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      inviteStaff(db, admin, { email: c.email, role: "staff", permissions: [] }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(
      await inviteStaff(db, admin, { email: c.email, role: "staff", permissions: ["orders"] }),
    ).toMatchObject({ status: "added" });

    const staff = await loadActor(db, { id: c.id });
    expect(staff?.role).toBe("staff");
    expect(can(staff, "orders")).toBe(true);
    expect(can(staff, "products")).toBe(false);
    expect(can(staff, "panel")).toBe(true);
    expect(can(staff)).toBe(false);
    await adminListOrders(db, staff, {});
    await expect(adminListUsers(db, staff, {})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(updateShopSettings(db, staff, DEFAULT_SHOP)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    await updateStaff(db, admin, c.id, { role: "staff", permissions: ["orders", "delivery"] });
    await updateShopSettings(db, await loadActor(db, { id: c.id }), DEFAULT_SHOP);

    expect((await listStaff(db, admin)).members.some((m) => m.id === c.id)).toBe(true);
    await removeStaff(db, admin, c.id);
    expect((await loadActor(db, { id: c.id }))?.role).toBe("customer");
  });

  it("invites an email that has no account yet; the role applies on sign-up", async () => {
    expect(
      await inviteStaff(db, admin, {
        email: "New.Worker@example.ge",
        role: "staff",
        permissions: ["products"],
      }),
    ).toEqual({ status: "invited" });
    expect((await listStaff(db, admin)).invites[0]?.email).toBe("new.worker@example.ge");
    await db
      .insert(schema.user)
      .values({ id: "new-worker", name: "ახალი", email: "new.worker@example.ge" });
    expect(await applyStaffInvite(db, "new-worker", "new.worker@example.ge")).toBe(true);
    const a = await loadActor(db, { id: "new-worker" });
    expect(a?.permissions).toEqual(["products"]);
    expect((await listStaff(db, admin)).invites).toHaveLength(0);
    await db.delete(schema.user).where(eq(schema.user.id, "new-worker"));
  });
});
