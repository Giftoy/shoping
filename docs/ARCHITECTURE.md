# Architecture

## Principles

1. **Domain logic is framework-free.** Compatibility, trade-in pricing, comparison, cart splitting and money live in `@kokrochina/core`
   as pure functions with unit tests. The web app and future mobile app / workers reuse them.
2. **The database is the source of truth.** The cart cookie stores only variant ids and
   quantities; prices are always re-read from Postgres.
3. **Money is integer tetri.** Never floats.
4. **Server first.** Pages are React Server Components that query the DB directly;
   mutations are Server Actions validated with Zod. Client components only where interaction
   needs it (size picker, swipe feed, add-look button, sign-in form).
5. **One order, many shops.** `orders` (what the shopper pays, one delivery) →
   `shop_orders` (one per shop, its own status and payout) → `order_items`.

## Data model

```
device_models (Nova 11, Orbi S5 …, trade-in base value)
   │
user ─┬─ session / account (Better Auth)
      ├─ user_devices ("my phone")
      ├─ likes ── products
      └─ shop_members ── shops ── products ── variants (storage, price delta, stock)
                                    │   ├─ device_model_id (phones)
                                    │   └─ fits[] (accessories: model slugs or "*")
bundles ── bundle_items ────────────┘
orders (trade_in_credit) ── shop_orders ── order_items ── variants
trade_ins (model, storage, condition, quoted / final value, status)
```

Accessories carry `fits` (a Postgres text array with a GIN index), so "only for my phone"
is a single `fits && ARRAY[$model, '*']` query.

## Inspiration

Structure and conventions follow well-regarded open-source projects:
create-t3-turbo and next-forge (monorepo layout, shared packages),
Medusa / Mercur (multi-vendor order splitting into per-seller orders),
and Vercel Commerce (server-first storefront, cookie cart).
