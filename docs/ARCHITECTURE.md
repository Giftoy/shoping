# Architecture

## Principles

1. **Domain logic is framework-free.** Compatibility, trade-in pricing, comparison, cart totals, the order status machine and money live in `@kokrochina/core`
   as pure functions with unit tests. The web app and future mobile app / workers reuse them.
2. **The database is the source of truth.** The cart cookie stores only variant ids and
   quantities; prices are always re-read from Postgres.
3. **Money is integer tetri.** Never floats.
4. **Server first.** Pages are React Server Components that query the DB directly;
   mutations are Server Actions validated with Zod. Client components only where interaction
   needs it (size picker, swipe feed, add-look button, sign-in form).
5. **One store, two roles.** Customers register and see their own orders; admins (the store
   owner and staff) run everything from `/admin`. Roles and bans are re-read from the database
   on every request, and every admin change is written to `audit_log`.

## Data model

```
device_models (Nova 11, Orbi S5 …, trade-in base value)
   │
user ─┬─ session / account (Better Auth)
      ├─ user_devices ("my phone")
      ├─ likes ── products
      └─ orders (status, trade_in_credit) ── order_items ── variants
                                                               │
products ── variants (storage, price delta, stock) ────────────┘
   ├─ device_model_id (phones)
   └─ fits[] (accessories: model slugs or "*")
bundles ── bundle_items ── products
payments ── orders
trade_ins (model, storage, condition, quoted / final value, status)
```

Accessories carry `fits` (a Postgres text array with a GIN index), so "only for my phone"
is a single `fits && ARRAY[$model, '*']` query.

## Inspiration

Structure and conventions follow well-regarded open-source projects:
create-t3-turbo and next-forge (monorepo layout, shared packages),
Medusa (order status machine, payment provider interface),
and Vercel Commerce (server-first storefront, cookie cart).
