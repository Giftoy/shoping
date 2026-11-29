import { count, type Db, eq, like, or, schema } from "@kokrochina/db";
import { z } from "zod";
import { type Actor, requireAdminWrite } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";

const { products, settings } = schema;
const KEY = "categories";
const Name = z.string().trim().min(2, "მინიმუმ 2 სიმბოლო").max(40);

async function stored(db: Db): Promise<string[]> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, KEY) });
  return Array.isArray(row?.value) ? (row.value as string[]) : [];
}

async function save(db: Pick<Db, "insert">, list: string[]) {
  await db
    .insert(settings)
    .values({ key: KEY, value: list })
    .onConflictDoUpdate({ target: settings.key, set: { value: list, updatedAt: new Date() } });
}

/**
 * Categories in the owner's order with how many products each holds. Categories that products
 * use but the owner never added still show up, after the ordered ones.
 */
export async function listCategories(db: Db) {
  const [list, used] = await Promise.all([
    stored(db),
    db
      .select({ name: products.category, n: count() })
      .from(products)
      .groupBy(products.category)
      .orderBy(products.category),
  ]);
  const counts = new Map(used.map((u) => [u.name, u.n]));
  const names = [...list, ...used.map((u) => u.name).filter((n) => !list.includes(n))];
  return names.map((name) => ({ name, products: counts.get(name) ?? 0 }));
}

export async function addCategory(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdminWrite(actor, "products");
  const name = Name.parse(raw);
  const all = (await listCategories(db)).map((c) => c.name);
  if (all.some((c) => c.toLowerCase() === name.toLowerCase()))
    throw new AppError("CONFLICT", "ასეთი კატეგორია უკვე არსებობს");
  await save(db, [...all, name]);
  await audit(db, a.userId, "category.added", "settings", KEY, { name });
  return name;
}

/** Renames a category and moves every product in it. */
export async function renameCategory(db: Db, actor: Actor | null, from: string, raw: unknown) {
  const a = requireAdminWrite(actor, "products");
  const to = Name.parse(raw);
  const all = (await listCategories(db)).map((c) => c.name);
  if (!all.includes(from)) throw new AppError("NOT_FOUND", "კატეგორია ვერ მოიძებნა");
  if (to !== from && all.some((c) => c.toLowerCase() === to.toLowerCase() && c !== from))
    throw new AppError("CONFLICT", "ასეთი კატეგორია უკვე არსებობს");
  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({ category: to, updatedAt: new Date() })
      .where(eq(products.category, from));
    await save(
      tx,
      all.map((c) => (c === from ? to : c)),
    );
  });
  await audit(db, a.userId, "category.renamed", "settings", KEY, { from, to });
  return to;
}

/** Only empty categories can go, so no product is left without one. */
export async function removeCategory(db: Db, actor: Actor | null, name: string) {
  const a = requireAdminWrite(actor, "products");
  const all = await listCategories(db);
  const c = all.find((x) => x.name === name);
  if (!c) throw new AppError("NOT_FOUND", "კატეგორია ვერ მოიძებნა");
  if (c.products > 0)
    throw new AppError("CONFLICT", `კატეგორიაში ${c.products} ნივთია. ჯერ ისინი გადაიტანე.`);
  await save(
    db,
    all.filter((x) => x.name !== name).map((x) => x.name),
  );
  await audit(db, a.userId, "category.removed", "settings", KEY, { name });
}

export async function moveCategory(db: Db, actor: Actor | null, name: string, dir: "up" | "down") {
  requireAdminWrite(actor, "products");
  const all = (await listCategories(db)).map((c) => c.name);
  const i = all.indexOf(name);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return all;
  [all[i], all[j]] = [all[j] as string, all[i] as string];
  await save(db, all);
  return all;
}

/** A slug that no product uses yet: base, base-2, base-3… */
export async function freeSlug(db: Db, base: string) {
  const root = base || "product";
  const taken = new Set(
    (
      await db
        .select({ slug: products.slug })
        .from(products)
        .where(or(eq(products.slug, root), like(products.slug, `${root}-%`)))
    ).map((r) => r.slug),
  );
  if (!taken.has(root)) return root;
  for (let n = 2; ; n++) if (!taken.has(`${root}-${n}`)) return `${root}-${n}`;
}
