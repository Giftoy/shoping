import { CONDITIONS, ORDER_STATUSES, type STORAGE_BONUS } from "@kokrochina/core";
import { STAFF_PERMISSIONS } from "@kokrochina/db/schema";
import { z } from "zod";

const tetri = z.number().int().min(0).max(100_000_000);
const slug = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "მხოლოდ ლათინური პატარა ასოები, ციფრები და ტირე");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
/** Georgian mobile: 5XX XXX XXX, optional +995. */
const phone = z
  .string()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^(\+995)?5\d{8}$/, "ტელეფონის ნომერი არასწორია"));

export const CheckoutInput = z
  .object({
    items: z
      .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
      .min(1)
      .max(50),
    tradeIn: z
      .object({
        model: z.string().min(1).max(64),
        storage: z.union([z.literal(128), z.literal(256), z.literal(512)]) satisfies z.ZodType<
          keyof typeof STORAGE_BONUS
        >,
        condition: z.enum(
          Object.keys(CONDITIONS) as [keyof typeof CONDITIONS, ...(keyof typeof CONDITIONS)[]],
        ),
      })
      .nullish(),
    customerName: z.string().trim().min(2).max(80),
    phone,
    fulfillment: z.enum(["courier", "pickup"]).default("courier"),
    address: z.string().trim().max(300).optional(),
    paymentMethod: z.enum(["card", "installment", "cash", "transfer"]),
    idempotencyKey: z.string().min(8).max(100),
  })
  .superRefine((c, ctx) => {
    if (c.fulfillment === "courier" && (c.address ?? "").length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "მიუთითე მიწოდების მისამართი" });
  });
export type CheckoutInput = z.input<typeof CheckoutInput>;

const PhoneSpecs = z.object({
  screen: z.string().min(1).max(60),
  camera: z.string().min(1).max(60),
  battery: z.string().min(1).max(30),
  screenIn: z.number().min(1).max(15),
  cameraMp: z.number().min(1).max(500),
  batteryMah: z.number().int().min(100).max(30_000),
});

export const VariantInput = z.object({
  label: z.string().trim().min(1).max(40),
  priceDelta: z.number().int().min(-100_000_000).max(100_000_000).default(0),
  stock: z.number().int().min(0).max(100_000),
});

export const ProductInput = z
  .object({
    slug,
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(5000).optional(),
    category: z.string().trim().min(2).max(40),
    art: z.enum(["phone", "fold", "case", "glass", "charger", "buds", "watch", "power"]),
    color: hexColor,
    brand: z.string().trim().max(40).nullish(),
    price: tetri.min(100),
    compareAtPrice: tetri.nullish(),
    condition: z.enum(["new", "used"]).default("new"),
    batteryHealth: z.number().int().min(1).max(100).nullish(),
    warrantyMonths: z.number().int().min(0).max(60).default(12),
    deviceModel: z.string().max(64).nullish(),
    specs: PhoneSpecs.nullish(),
    fits: z.array(z.string().min(1).max(64)).max(100).default([]),
    published: z.boolean().default(true),
    seoTitle: z.string().trim().max(70).nullish(),
    seoDescription: z.string().trim().max(170).nullish(),
    variants: z.array(VariantInput).min(1).max(20),
  })
  .superRefine((p, ctx) => {
    if (p.compareAtPrice != null && p.compareAtPrice <= p.price) {
      ctx.addIssue({
        code: "custom",
        path: ["compareAtPrice"],
        message: "ძველი ფასი ახალზე მეტი უნდა იყოს",
      });
    }
    if (p.condition === "used" && p.deviceModel && p.batteryHealth == null) {
      ctx.addIssue({
        code: "custom",
        path: ["batteryHealth"],
        message: "მეორად ტელეფონზე ბატარეის მდგომარეობა სავალდებულოა",
      });
    }
    const labels = p.variants.map((v) => v.label);
    if (new Set(labels).size !== labels.length) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "ვარიანტების სახელები არ უნდა მეორდებოდეს",
      });
    }
  });
export type ProductInput = z.input<typeof ProductInput>;

export const ProductPatch = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  brand: z.string().trim().max(40).nullish(),
  slug: slug.optional(),
  category: z.string().trim().min(2).max(40).optional(),
  description: z.string().trim().max(5000).optional(),
  warrantyMonths: z.number().int().min(0).max(60).optional(),
  seoTitle: z.string().trim().max(70).nullish(),
  seoDescription: z.string().trim().max(170).nullish(),
  price: tetri.min(100).optional(),
  compareAtPrice: tetri.nullish(),
  fits: z.array(z.string().min(1).max(64)).max(100).optional(),
  published: z.boolean().optional(),
});

export const StockUpdate = z
  .array(z.object({ variantId: z.uuid(), stock: z.number().int().min(0).max(100_000) }))
  .min(1)
  .max(50);

export const OrderStatusInput = z.object({ status: z.enum(ORDER_STATUSES) });

export const TradeInInspection = z.object({
  accept: z.boolean(),
  finalValue: tetri.optional(),
  note: z.string().max(500).optional(),
});

export const ProductQuery = z.object({
  category: z.string().max(40).optional(),
  condition: z.enum(["new", "used"]).optional(),
  fits: z.string().max(64).optional(),
  q: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

export const ProfileUpdate = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional(),
});

export const RoleInput = z.object({ role: z.enum(["customer", "admin"]) });
export const BanInput = z.object({ banned: z.boolean() });

export const DeviceModelInput = z.object({
  slug,
  brand: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  tradeInBase: tetri,
});

export const AdminListQuery = z.object({
  q: z.string().max(80).optional(),
  kind: z.enum(["phone", "accessory"]).optional(),
  status: z.string().max(30).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const MEDIA_TYPES = ["image/webp", "image/jpeg", "image/png", "image/avif"] as const;
export const MEDIA_MAX_BYTES = 3 * 1024 * 1024;

export const MediaInput = z.object({
  mime: z.enum(MEDIA_TYPES, "მხოლოდ სურათი: WebP, JPEG, PNG ან AVIF"),
  bytes: z
    .instanceof(Uint8Array)
    .refine((b) => b.byteLength > 0, "ფაილი ცარიელია")
    .refine((b) => b.byteLength <= MEDIA_MAX_BYTES, "სურათი 3 MB-ზე დიდი არ უნდა იყოს"),
  width: z.number().int().min(1).max(10_000).nullish(),
  height: z.number().int().min(1).max(10_000).nullish(),
  alt: z.string().trim().max(200).nullish(),
});
export type MediaInput = z.input<typeof MediaInput>;

const shortText = (max: number) => z.string().trim().max(max);

export const SiteContentInput = z.object({
  storeName: shortText(60).min(1),
  brandColor: hexColor.default("#7047eb"),
  phone: shortText(40),
  address: shortText(160),
  heroTitle: shortText(120).min(1),
  heroText: shortText(400),
  heroCta: shortText(40),
  heroCtaHref: shortText(200).regex(/^(\/|https:\/\/)/, "ბმული უნდა იწყებოდეს / ან https://-ით"),
  heroImageId: z.uuid().nullable(),
  promises: z
    .array(z.object({ title: shortText(60), text: shortText(200) }))
    .max(8)
    .transform((list) => list.filter((p) => p.title)),
  seoTitle: shortText(70).min(1),
  seoDescription: shortText(170),
  ogImageId: z.uuid().nullable(),
});

export const QuickEditInput = z.object({
  price: tetri.min(100),
  /** Only for products with one variant; others edit stock per variant. */
  stock: z.number().int().min(0).max(100_000).optional(),
  published: z.boolean(),
});

export const DiscountInput = z.object({ percent: z.number().int().min(0).max(90) });

export const ShopSettingsInput = z.object({
  deliveryFee: tetri,
  freeDeliveryFrom: tetri,
  courierNote: shortText(160),
  pickupEnabled: z.boolean(),
  pickupAddress: shortText(200),
  pickupHours: shortText(100),
  transferEnabled: z.boolean(),
  transferDetails: shortText(400),
  installmentEnabled: z.boolean(),
  installmentMonths: z.number().int().min(3).max(48),
});

export const StaffInput = z.object({
  role: z.enum(["staff", "admin"]),
  permissions: z.array(z.enum(STAFF_PERMISSIONS)).max(4).default([]),
});
export const StaffInvite = StaffInput.extend({
  email: z.email("ელფოსტა არასწორია").transform((e) => e.trim().toLowerCase()),
});

/** A sale at the shop's register (staff with the "sales" area). */
export const StoreSaleInput = z.object({
  items: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1)
    .max(50),
  payment: z.enum(["cash", "tbc", "bog"]),
  /** Discount off the whole sale, in tetri. */
  discount: tetri.default(0),
  customerName: z.string().trim().max(80).optional(),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => v || undefined)
    .pipe(phone.optional()),
  idempotencyKey: z.string().min(8).max(100),
});
export type StoreSaleInput = z.input<typeof StoreSaleInput>;
