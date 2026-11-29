import {
  type Actor,
  adminListOrders,
  adminListProducts,
  adminListUsers,
  adminStats,
  DEMO_VIEWER_ID,
  loadActor,
  searchProducts,
  setProductPublished,
  setUserBanned,
  setUserRole,
  updateProfile,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, db, hasDb, reseed } from "./helpers";

async function newUser(id: string): Promise<Actor> {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@example.ge` });
  const actor = await loadActor(db, { id });
  if (!actor) throw new Error("no actor");
  return actor;
}

describe.skipIf(!hasDb)("registration and admin", () => {
  beforeEach(reseed);

  it("registers new users as customers without admin access", async () => {
    const u = await newUser("u-new");
    expect(u.role).toBe("customer");
    await expect(adminStats(db, u)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(adminListUsers(db, u)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateProfile(db, u, { name: "ნინო", phone: "+995 555 11 22 33" }),
    ).resolves.toMatchObject({
      name: "ნინო",
    });
  });

  it("hides unpublished products from the catalog", async () => {
    const [first] = await searchProducts(db, { q: "iphone" });
    if (!first) throw new Error("no product");
    await setProductPublished(db, admin, first.id, false);
    const after = await searchProducts(db, { q: "iphone" });
    expect(after.some((p) => p.id === first.id)).toBe(false);
  });

  it("manages roles and bans, but never against the admin themself", async () => {
    const u = await newUser("u-role");
    await expect(setUserRole(db, u, u.userId, { role: "admin" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(setUserRole(db, admin, admin.userId, { role: "customer" })).rejects.toMatchObject({
      code: "VALIDATION",
    });
    await expect(setUserRole(db, admin, u.userId, { role: "admin" })).resolves.toMatchObject({
      role: "admin",
    });

    await db
      .insert(schema.session)
      .values({ id: "s1", token: "t1", userId: u.userId, expiresAt: new Date(Date.now() + 1e7) });
    await setUserBanned(db, admin, u.userId, { banned: true });
    expect(
      await db.query.session.findFirst({ where: eq(schema.session.userId, u.userId) }),
    ).toBeUndefined();
    expect(await loadActor(db, { id: u.userId })).toBeNull();
    await expect(setUserBanned(db, admin, admin.userId, { banned: true })).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });

  it("reports store stats only to admins", async () => {
    const stats = await adminStats(db, admin);
    expect(stats.products).toBeGreaterThan(0);
    expect(stats.orders30d).toBeGreaterThan(0);
    await expect(adminStats(db, null)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe.skipIf(!hasDb)("admin lists", () => {
  beforeEach(reseed);
  it("lists users with order counts and filters", async () => {
    const users = await adminListUsers(db, admin, { status: "admin" });
    expect(users.every((u) => u.role === "admin")).toBe(true);
    expect(users.map((u) => u.email)).toContain("admin@kokrochina.ge");
    expect(users.every((u) => typeof u.orders === "number")).toBe(true);
    expect((await adminListOrders(db, admin, { status: "delivered" })).length).toBeGreaterThan(0);
    expect((await adminListProducts(db, admin, { q: "iphone" })).length).toBeGreaterThan(0);
  });
});

describe.skipIf(!hasDb)("demo admin", () => {
  beforeEach(reseed);
  it("can look at the admin panel but change nothing", async () => {
    const demo = await loadActor(db, { id: DEMO_VIEWER_ID });
    expect(demo).toMatchObject({ role: "admin", readOnly: true });
    await expect(adminStats(db, demo)).resolves.toBeTruthy();
    await expect(adminListOrders(db, demo)).resolves.toBeTruthy();
    const [p] = await adminListProducts(db, demo);
    if (!p) throw new Error("no product");
    await expect(setProductPublished(db, demo, p.id, false)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(setUserBanned(db, demo, "demo-admin", { banned: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});
