import {
  addProductImage,
  DEFAULT_SITE,
  getMedia,
  getSiteContent,
  moveProductImage,
  removeProductImage,
  updateProduct,
  updateSiteContent,
} from "@kokrochina/api";
import { asc, eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, customer, db, hasDb, reseed, variant } from "./helpers";

const png = (n: number) => ({ mime: "image/png" as const, bytes: new Uint8Array([n, 1, 2, 3]) });

describe.skipIf(!hasDb)("site content and photos", () => {
  beforeEach(reseed);

  it("returns defaults, then the saved content; only admins can save", async () => {
    await db.delete(schema.settings);
    expect((await getSiteContent(db)).heroTitle).toBe(DEFAULT_SITE.heroTitle);
    const next = { ...DEFAULT_SITE, heroTitle: "ახალი ჰერო", heroCtaHref: "/catalog" };
    await expect(updateSiteContent(db, customer, next)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await updateSiteContent(db, admin, next);
    expect((await getSiteContent(db)).heroTitle).toBe("ახალი ჰერო");
    await expect(
      updateSiteContent(db, admin, { ...next, heroCtaHref: "javascript:alert(1)" }),
    ).rejects.toThrow();
  });

  it("uploads, orders and removes product photos", async () => {
    const { product } = await variant("iphone-17-pro");
    const a = await addProductImage(db, admin, product.id, png(1));
    const b = await addProductImage(db, admin, product.id, png(2));
    await moveProductImage(db, admin, product.id, b.id, "up");
    const order = await db
      .select()
      .from(schema.productImages)
      .where(eq(schema.productImages.productId, product.id))
      .orderBy(asc(schema.productImages.position));
    expect(order.map((x) => x.mediaId)).toEqual([b.id, a.id]);
    expect((await getMedia(db, a.id))?.bytes.length).toBe(4);
    await removeProductImage(db, admin, product.id, b.id);
    expect(await getMedia(db, b.id)).toBeNull();
    await expect(
      addProductImage(db, admin, product.id, {
        mime: "text/html" as "image/png",
        bytes: new Uint8Array([1]),
      }),
    ).rejects.toThrow();
    await expect(addProductImage(db, customer, product.id, png(3))).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("edits SEO fields and refuses a taken slug", async () => {
    const { product } = await variant("iphone-17-pro");
    await updateProduct(db, admin, product.id, {
      seoTitle: "iPhone 17 Pro ფასი",
      slug: "iphone-17-pro-x",
    });
    await expect(
      updateProduct(db, admin, product.id, { slug: "galaxy-s25-ultra" }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});
