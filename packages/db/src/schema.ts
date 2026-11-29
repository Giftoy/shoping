import { ORDER_STATUSES } from "@kokrochina/core";
import { relations } from "drizzle-orm";
import {
  boolean,
  customType,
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

export const userRole = pgEnum("user_role", ["customer", "staff", "admin"]);

/** What a staff member may manage. The owner (admin) can do everything. */
export const STAFF_PERMISSIONS = ["sales", "orders", "products", "delivery", "reports"] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  role: userRole().notNull().default("customer"),
  /** Staff only: which admin areas this person may use. */
  permissions: text().array().$type<StaffPermission[]>().notNull().default([]),
  phone: text(),
  banned: boolean().notNull().default(false),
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

/* ───────────── Catalog ───────────── */

export const productArt = pgEnum("product_art", [
  "phone",
  "fold",
  "case",
  "glass",
  "charger",
  "buds",
  "watch",
  "power",
]);
export const productCondition = pgEnum("product_condition", ["new", "used"]);

/** Phone models known to the platform: used for "my phone", compatibility and trade-in. */
export const deviceModels = pgTable("device_models", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  brand: text().notNull(),
  name: text().notNull(),
  /** Trade-in base value (128 GB, perfect condition), in tetri. 0 = not accepted. */
  tradeInBase: integer().notNull().default(0),
  ...timestamps,
});

export type PhoneSpecs = {
  screen: string;
  camera: string;
  battery: string;
  /** Numeric values for comparison. */
  screenIn: number;
  cameraMp: number;
  batteryMah: number;
};

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text(),
    category: text().notNull(),
    art: productArt().notNull(),
    color: text().notNull(),
    /** Maker shown in the admin table and filters, e.g. Apple, Samsung. */
    brand: text(),
    /** Base price in tetri; variants add a delta. */
    price: integer().notNull(),
    compareAtPrice: integer(),
    condition: productCondition().notNull().default("new"),
    /** Verified battery health for used phones, 0..100. */
    batteryHealth: integer(),
    warrantyMonths: integer().notNull().default(24),
    /** Phones: which model this is (links accessories and trade-in). */
    deviceModelId: uuid().references(() => deviceModels.id),
    specs: jsonb().$type<PhoneSpecs>(),
    /** Accessories: model slugs this fits, or ["*"] when universal. */
    fits: text().array().notNull().default([]),
    sameDay: boolean().notNull().default(true),
    published: boolean().notNull().default(true),
    /** SEO overrides; fall back to name / description when empty. */
    seoTitle: text(),
    seoDescription: text(),
    ...timestamps,
  },
  (t) => [index().on(t.category), index().using("gin", t.fits)],
);

export const variants = pgTable(
  "variants",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** "128 GB", "256 GB", or "სტანდარტი" for single-variant accessories. */
    label: text().notNull(),
    priceDelta: integer().notNull().default(0),
    stock: integer().notNull().default(0),
    position: integer().notNull().default(0),
  },
  (t) => [uniqueIndex().on(t.productId, t.label)],
);

/* ───────────── Media and site content ───────────── */

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/**
 * Uploaded images, stored in Postgres so the shop needs no extra storage service.
 * Images are resized in the browser before upload (≤ 1600 px WebP), so rows stay small.
 */
export const media = pgTable("media", {
  id: uuid().primaryKey().defaultRandom(),
  mime: text().notNull(),
  bytes: bytea().notNull(),
  size: integer().notNull(),
  width: integer(),
  height: integer(),
  alt: text(),
  createdAt: timestamp().notNull().defaultNow(),
});

export const productImages = pgTable(
  "product_images",
  {
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    mediaId: uuid()
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.mediaId] })],
);

export type SiteContent = {
  storeName: string;
  /** Main color of the site and the admin panel (hex). */
  brandColor: string;
  phone: string;
  address: string;
  heroTitle: string;
  heroText: string;
  heroCta: string;
  heroCtaHref: string;
  heroImageId: string | null;
  promises: Array<{ title: string; text: string }>;
  seoTitle: string;
  seoDescription: string;
  ogImageId: string | null;
};

/** Delivery, pickup and payment options the owner sets in the admin panel. Money in tetri. */
export type ShopSettings = {
  deliveryFee: number;
  freeDeliveryFrom: number;
  courierNote: string;
  pickupEnabled: boolean;
  pickupAddress: string;
  pickupHours: string;
  transferEnabled: boolean;
  transferDetails: string;
  installmentEnabled: boolean;
  installmentMonths: number;
};

/** Editable site content and SEO defaults: one row per key ("site"). */
export const settings = pgTable("settings", {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  ...timestamps,
});

/** Ready bundles: a phone together with matching accessories. */
export const bundles = pgTable("bundles", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  position: integer().notNull().default(0),
  ...timestamps,
});

export const bundleItems = pgTable(
  "bundle_items",
  {
    bundleId: uuid()
      .notNull()
      .references(() => bundles.id, { onDelete: "cascade" }),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.bundleId, t.productId] })],
);

/** The signed-in shopper's own phone. Guests keep it in a cookie. */
export const userDevices = pgTable("user_devices", {
  userId: text()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  deviceModelId: uuid()
    .notNull()
    .references(() => deviceModels.id),
  storage: integer().notNull().default(128),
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

/* ───────────── Orders ───────────── */

export const orderStatus = pgEnum("order_status", ORDER_STATUSES);
export const paymentMethod = pgEnum("payment_method", ["card", "installment", "cash", "transfer"]);
export const fulfillment = pgEnum("fulfillment", ["courier", "pickup", "store"]);
/** How an in-store sale was paid at the register. */
export const STORE_PAYMENTS = ["cash", "tbc", "bog"] as const;
export type StorePayment = (typeof STORE_PAYMENTS)[number];
export const storePayment = pgEnum("store_payment", STORE_PAYMENTS);

export const orders = pgTable("orders", {
  id: uuid().primaryKey().defaultRandom(),
  number: integer().generatedAlwaysAsIdentity({ startWith: 1000 }),
  userId: text().references(() => user.id, { onDelete: "set null" }),
  /** Client-generated key so a double-submitted checkout creates one order. */
  idempotencyKey: text().unique(),
  status: orderStatus().notNull().default("pending"),
  paymentMethod: paymentMethod().notNull().default("card"),
  fulfillment: fulfillment().notNull().default("courier"),
  customerName: text(),
  phone: text(),
  subtotal: integer().notNull(),
  delivery: integer().notNull(),
  tradeInCredit: integer().notNull().default(0),
  total: integer().notNull(),
  address: text(),
  /** In-store sales (fulfillment "store"): register payment and who sold it. */
  storePayment: storePayment(),
  soldById: text().references(() => user.id, { onDelete: "set null" }),
  ...timestamps,
});

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: uuid()
      .notNull()
      .references(() => variants.id),
    productName: text().notNull(),
    label: text().notNull(),
    unitPrice: integer().notNull(),
    quantity: integer().notNull(),
    returned: boolean().notNull().default(false),
  },
  (t) => [index().on(t.orderId)],
);

export const tradeInStatus = pgEnum("trade_in_status", [
  "quoted",
  "scheduled",
  "inspected",
  "accepted",
  "rejected",
]);

/** An old phone handed to the courier when the new one is delivered. */
export const tradeIns = pgTable(
  "trade_ins",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid().references(() => orders.id, { onDelete: "set null" }),
    deviceModelId: uuid()
      .notNull()
      .references(() => deviceModels.id),
    storage: integer().notNull(),
    condition: text({ enum: ["perfect", "good", "scratched"] }).notNull(),
    quotedValue: integer().notNull(),
    finalValue: integer(),
    status: tradeInStatus().notNull().default("quoted"),
    ...timestamps,
  },
  (t) => [index().on(t.orderId)],
);

export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "failed", "refunded"]);

export const payments = pgTable(
  "payments",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text().notNull(),
    /** The provider's own id for this payment (unique per provider). */
    providerRef: text(),
    amount: integer().notNull(),
    status: paymentStatus().notNull().default("pending"),
    raw: jsonb(),
    ...timestamps,
  },
  (t) => [index().on(t.orderId), uniqueIndex().on(t.provider, t.providerRef)],
);

/** Append-only record of who changed what. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid().primaryKey().defaultRandom(),
    actorId: text(),
    action: text().notNull(),
    entity: text().notNull(),
    entityId: text().notNull(),
    data: jsonb(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [index().on(t.entity, t.entityId)],
);

/* ───────────── Relations ───────────── */

export const deviceModelsRelations = relations(deviceModels, ({ many }) => ({
  products: many(products),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  deviceModel: one(deviceModels, {
    fields: [products.deviceModelId],
    references: [deviceModels.id],
  }),
  variants: many(variants),
  images: many(productImages),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
  media: one(media, { fields: [productImages.mediaId], references: [media.id] }),
}));
export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}));
export const bundlesRelations = relations(bundles, ({ many }) => ({ items: many(bundleItems) }));
export const bundleItemsRelations = relations(bundleItems, ({ one }) => ({
  bundle: one(bundles, { fields: [bundleItems.bundleId], references: [bundles.id] }),
  product: one(products, { fields: [bundleItems.productId], references: [products.id] }),
}));
export const userDevicesRelations = relations(userDevices, ({ one }) => ({
  deviceModel: one(deviceModels, {
    fields: [userDevices.deviceModelId],
    references: [deviceModels.id],
  }),
}));
export const tradeInsRelations = relations(tradeIns, ({ one }) => ({
  deviceModel: one(deviceModels, {
    fields: [tradeIns.deviceModelId],
    references: [deviceModels.id],
  }),
  order: one(orders, { fields: [tradeIns.orderId], references: [orders.id] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  payments: many(payments),
  tradeIns: many(tradeIns),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  variant: one(variants, { fields: [orderItems.variantId], references: [variants.id] }),
}));
