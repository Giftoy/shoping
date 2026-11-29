# Architecture

## Principles

1. **Domain logic is framework-free.** Sizing, cart splitting and money live in `@molo/core`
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
user ─┬─ session / account (Better Auth)
      ├─ fit_profiles (chest / waist / hips / shoe)
      ├─ likes ── products
      └─ shop_members ── shops ── products ── variants (size, stock)
                                     │
looks ── look_items ─────────────────┘
orders ── shop_orders ── order_items ── variants
```

Each product carries its shop's `size_chart` (jsonb), which the fit engine scores against
the shopper's measurements to show "M · 94% fits you" on every card.

## Inspiration

Structure and conventions follow well-regarded open-source projects:
create-t3-turbo and next-forge (monorepo layout, shared packages),
Medusa / Mercur (multi-vendor order splitting into per-seller orders),
and Vercel Commerce (server-first storefront, cookie cart).
