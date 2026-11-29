import type { SizeRow } from "@molo/core";
import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ───────────── Auth (Better Auth core tables) ───────────── */

export const userRole = pgEnum("user_role", ["customer", "seller", "admin"]);

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default("customer"),
  ...timestamps,
});

export const session = pgTable("session", {
  id: text().primaryKey(),
  expiresAt: timestamp().notNull(),
  token: text().notNull().unique(),
  ipAddress: text(),
  userAgent: text(),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  userId: text()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: timestamp(),
  refreshTokenExpiresAt: timestamp(),
  scope: text(),
  password: text(),
  ...timestamps,
});

export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: timestamp().notNull(),
  ...timestamps,
});

/* ───────────── Marketplace ───────────── */

export const shops = pgTable("shops", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  name: text().notNull(),
  initial: text().notNull(),
  color: text().notNull(),
  description: text(),
  ...timestamps,
});

export const shopMembers = pgTable(
  "shop_members",
  {
    shopId: uuid()
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text({ enum: ["owner", "staff"] })
      .notNull()
      .default("owner"),
  },
  (t) => [primaryKey({ columns: [t.shopId, t.userId] })],
);

export const garmentKind = pgEnum("garment_kind", [
  "tee",
  "coat",
  "jacket",
  "dress",
  "pants",
  "skirt",
  "hoodie",
]);

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    shopId: uuid()
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text(),
    category: text().notNull(),
    gender: text({ enum: ["women", "men", "unisex"] })
      .notNull()
      .default("women"),
    garment: garmentKind().notNull(),
    color: text().notNull(),
    /** Prices in tetri. */
    price: integer().notNull(),
    compareAtPrice: integer(),
    sizeChart: jsonb().$type<SizeRow[]>().notNull().default([]),
    tryAtHome: boolean().notNull().default(true),
    sameDay: boolean().notNull().default(true),
    published: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [index().on(t.shopId), index().on(t.category)],
);

export const variants = pgTable(
  "variants",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text().notNull(),
    stock: integer().notNull().default(0),
  },
  (t) => [uniqueIndex().on(t.productId, t.size)],
);

export const looks = pgTable("looks", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  position: integer().notNull().default(0),
  ...timestamps,
});

export const lookItems = pgTable(
  "look_items",
  {
    lookId: uuid()
      .notNull()
      .references(() => looks.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.lookId, t.productId] })],
);

export const fitProfiles = pgTable("fit_profiles", {
  userId: text()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  chestCm: integer(),
  waistCm: integer(),
  hipsCm: integer(),
  shoeEu: integer(),
  ...timestamps,
});

export const likes = pgTable(
  "likes",
  {
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);

/* ───────────── Orders: one order, one courier, split per shop ───────────── */

export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "packing",
  "out_for_delivery",
  "delivered",
  "returned",
  "cancelled",
]);

export const orders = pgTable("orders", {
  id: uuid().primaryKey().defaultRandom(),
  number: integer().generatedAlwaysAsIdentity({ startWith: 1000 }),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  status: orderStatus().notNull().default("pending"),
  subtotal: integer().notNull(),
  delivery: integer().notNull(),
  total: integer().notNull(),
  address: text(),
  tryAtHome: boolean().notNull().default(false),
  ...timestamps,
});

export const shopOrders = pgTable(
  "shop_orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    shopId: uuid()
      .notNull()
      .references(() => shops.id),
    status: orderStatus().notNull().default("pending"),
    subtotal: integer().notNull(),
    ...timestamps,
  },
  (t) => [index().on(t.shopId)],
);

export const orderItems = pgTable("order_items", {
  id: uuid().primaryKey().defaultRandom(),
  shopOrderId: uuid()
    .notNull()
    .references(() => shopOrders.id, { onDelete: "cascade" }),
  variantId: uuid()
    .notNull()
    .references(() => variants.id),
  productName: text().notNull(),
  size: text().notNull(),
  unitPrice: integer().notNull(),
  quantity: integer().notNull(),
  returned: boolean().notNull().default(false),
});

/* ───────────── Relations ───────────── */

export const shopsRelations = relations(shops, ({ many }) => ({
  products: many(products),
  members: many(shopMembers),
}));
export const shopMembersRelations = relations(shopMembers, ({ one }) => ({
  shop: one(shops, { fields: [shopMembers.shopId], references: [shops.id] }),
  user: one(user, { fields: [shopMembers.userId], references: [user.id] }),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  shop: one(shops, { fields: [products.shopId], references: [shops.id] }),
  variants: many(variants),
}));
export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}));
export const looksRelations = relations(looks, ({ many }) => ({ items: many(lookItems) }));
export const lookItemsRelations = relations(lookItems, ({ one }) => ({
  look: one(looks, { fields: [lookItems.lookId], references: [looks.id] }),
  product: one(products, { fields: [lookItems.productId], references: [products.id] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({ shopOrders: many(shopOrders) }));
export const shopOrdersRelations = relations(shopOrders, ({ one, many }) => ({
  order: one(orders, { fields: [shopOrders.orderId], references: [orders.id] }),
  shop: one(shops, { fields: [shopOrders.shopId], references: [shops.id] }),
  items: many(orderItems),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  shopOrder: one(shopOrders, { fields: [orderItems.shopOrderId], references: [shopOrders.id] }),
  variant: one(variants, { fields: [orderItems.variantId], references: [variants.id] }),
}));
