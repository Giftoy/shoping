import { CONDITIONS, ORDER_STATUSES, type STORAGE_BONUS } from "@kokrochina/core";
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

export const CheckoutInput = z.object({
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
  address: z.string().trim().min(5).max(300),
  paymentMethod: z.enum(["card", "installment", "cash"]),
  idempotencyKey: z.string().min(8).max(100),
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
    shopId: z.uuid(),
    slug,
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(5000).optional(),
    category: z.string().trim().min(2).max(40),
    art: z.enum(["phone", "fold", "case", "glass", "charger", "buds", "watch", "power"]),
    color: hexColor,
    price: tetri.min(100),
    compareAtPrice: tetri.nullish(),
    condition: z.enum(["new", "used"]).default("new"),
    batteryHealth: z.number().int().min(1).max(100).nullish(),
    warrantyMonths: z.number().int().min(0).max(60).default(12),
    deviceModel: z.string().max(64).nullish(),
    specs: PhoneSpecs.nullish(),
    fits: z.array(z.string().min(1).max(64)).max(100).default([]),
    published: z.boolean().default(true),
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
  description: z.string().trim().max(5000).optional(),
  price: tetri.min(100).optional(),
  compareAtPrice: tetri.nullish(),
  fits: z.array(z.string().min(1).max(64)).max(100).optional(),
  published: z.boolean().optional(),
});

export const StockUpdate = z
  .array(z.object({ variantId: z.uuid(), stock: z.number().int().min(0).max(100_000) }))
  .min(1)
  .max(50);

export const ShopOrderStatusInput = z.object({ status: z.enum(ORDER_STATUSES) });

export const TradeInInspection = z.object({
  accept: z.boolean(),
  finalValue: tetri.optional(),
  note: z.string().max(500).optional(),
});

export const ProductQuery = z.object({
  category: z.string().max(40).optional(),
  shop: z.string().max(80).optional(),
  condition: z.enum(["new", "used"]).optional(),
  fits: z.string().max(64).optional(),
  q: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

const georgianPhone = phone;

export const ShopApplication = z.object({
  name: z.string().trim().min(2).max(60),
  slug,
  phone: georgianPhone,
  legalId: z
    .string()
    .trim()
    .regex(/^\d{9}(\d{2})?$/, "საიდენტიფიკაციო კოდი 9 ან 11 ციფრია"),
  description: z.string().trim().max(1000).optional(),
});
export type ShopApplication = z.input<typeof ShopApplication>;

export const ProfileUpdate = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: georgianPhone.optional(),
});

export const ShopStatusInput = z.object({ status: z.enum(["pending", "active", "suspended"]) });
export const RoleInput = z.object({ role: z.enum(["customer", "seller", "admin"]) });
export const BanInput = z.object({ banned: z.boolean() });

export const DeviceModelInput = z.object({
  slug,
  brand: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  tradeInBase: tetri,
});

export const AdminListQuery = z.object({
  q: z.string().max(80).optional(),
  status: z.string().max(30).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
