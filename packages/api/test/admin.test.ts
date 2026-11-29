import {
  type Actor,
  adminStats,
  applyForShop,
  createProduct,
  loadActor,
  searchProducts,
  setShopStatus,
  setUserBanned,
  setUserRole,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { db, hasDb, reseed } from "./helpers";

const admin: Actor = { userId: "demo-admin", role: "admin", shopIds: [] };

async function newUser(id: string): Promise<Actor> {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@example.ge` });
  const actor = await loadActor(db, { id });
  if (!actor) throw new Error("no actor");
  return actor;
}

const application = {
  name: "Tele Plus",
  slug: "tele-plus",
  phone: "+995 555 11 22 33",
  legalId: "405123456",
};

describe.skipIf(!hasDb)("registration and admin", () => {
  beforeEach(reseed);

  it("a shop application stays hidden until an admin approves it", async () => {
    const owner = await newUser("u-shop-owner");
    const shop = await applyForShop(db, owner, application);
    expect(shop.status).toBe("pending");
    await expect(
      applyForShop(db, owner, { ...application, slug: "tele-plus-2" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // The owner can already prepare products in a pending shop.
    const asOwner = await loadActor(db, { id: owner.userId });
    await createProduct(db, asOwner, {
      shopId: shop.id,
      slug: "tele-plus-charger",
      name: "დამტენი 20W",
      category: "დამტენი",
      art: "charger",
      color: "#ffffff",
      price: 3900,
      fits: ["*"],
      variants: [{ label: "სტანდარტი", stock: 5 }],
    });
    const hidden = await searchProducts(db, { q: "20W" });
    expect(hidden).toHaveLength(0);

    await expect(setShopStatus(db, owner, shop.id, { status: "active" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await setShopStatus(db, admin, shop.id, { status: "active" });
    const u = await db.query.user.findFirst({ where: eq(schema.user.id, owner.userId) });
    expect(u?.role).toBe("seller");
    expect(await searchProducts(db, { q: "20W" })).toHaveLength(1);

    await setShopStatus(db, admin, shop.id, { status: "suspended" });
    expect(await searchProducts(db, { q: "20W" })).toHaveLength(0);
    const suspended = await loadActor(db, { id: owner.userId });
    expect(suspended?.shopIds).toEqual([]);
  });

  it("validates the application", async () => {
    const owner = await newUser("u-bad");
    await expect(applyForShop(db, owner, { ...application, legalId: "12" })).rejects.toThrow();
    await expect(applyForShop(db, null, application)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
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

  it("reports platform stats only to admins", async () => {
    const stats = await adminStats(db, admin);
    expect(stats.shops).toBe(6);
    expect(stats.orders30d).toBeGreaterThan(0);
    await expect(adminStats(db, null)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe.skipIf(!hasDb)("admin lists", () => {
  beforeEach(reseed);
  it("lists users with order counts and filters", async () => {
    const { adminListUsers, adminListOrders, adminListShops, adminListProducts } = await import("@kokrochina/api");
    const users = await adminListUsers(db, admin, { status: "admin" });
    expect(users.every((u) => u.role === "admin")).toBe(true);
    expect(users.map((u) => u.email)).toContain("admin@kokrochina.ge");
    expect(users.every((u) => typeof u.orders === "number")).toBe(true);
    expect((await adminListOrders(db, admin, { status: "delivered" })).length).toBeGreaterThan(0);
    expect(await adminListShops(db, admin, { q: "mobi" })).toHaveLength(1);
    expect((await adminListProducts(db, admin, { q: "nova" })).length).toBeGreaterThan(0);
  });
});
