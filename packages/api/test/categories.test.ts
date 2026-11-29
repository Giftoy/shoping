import {
  addCategory,
  freeSlug,
  listCategories,
  moveCategory,
  removeCategory,
  renameCategory,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, customer, db, hasDb, reseed } from "./helpers";

describe.skipIf(!hasDb)("categories", () => {
  beforeEach(async () => {
    await reseed();
    await db.delete(schema.settings).where(eq(schema.settings.key, "categories"));
  });

  it("lists categories used by products, adds, orders and removes empty ones", async () => {
    const before = await listCategories(db);
    expect(before.some((c) => c.name === "ტელეფონი" && c.products > 0)).toBe(true);
    await expect(addCategory(db, customer, "კაბელი")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await addCategory(db, admin, "კაბელი");
    await expect(addCategory(db, admin, "კაბელი")).rejects.toMatchObject({ code: "CONFLICT" });
    let list = await listCategories(db);
    expect(list.at(-1)).toEqual({ name: "კაბელი", products: 0 });
    await moveCategory(db, admin, "კაბელი", "up");
    list = await listCategories(db);
    expect(list.at(-2)?.name).toBe("კაბელი");
    await removeCategory(db, admin, "კაბელი");
    expect((await listCategories(db)).some((c) => c.name === "კაბელი")).toBe(false);
    await expect(removeCategory(db, admin, "ტელეფონი")).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("renames a category and moves its products", async () => {
    const phones = (await listCategories(db)).find((c) => c.name === "ტელეფონი");
    await renameCategory(db, admin, "ტელეფონი", "სმარტფონი");
    const list = await listCategories(db);
    expect(list.find((c) => c.name === "სმარტფონი")?.products).toBe(phones?.products);
    expect(list.some((c) => c.name === "ტელეფონი")).toBe(false);
  });

  it("finds a free slug", async () => {
    const [p] = await db.select({ slug: schema.products.slug }).from(schema.products).limit(1);
    expect(await freeSlug(db, "brand-new-thing")).toBe("brand-new-thing");
    expect(await freeSlug(db, p?.slug ?? "")).toBe(`${p?.slug}-2`);
  });
});
