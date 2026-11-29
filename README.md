# MoLo

ქართული მაღაზიების ტანსაცმელი ერთ ვიტრინაში, შენს ზომაზე მორგებული.
Multi-vendor clothing marketplace: many shops, one cart, one courier.

## რა არის უკვე აწყობილი

| ფუნქცია                                                                        | სად                                      |
| ------------------------------------------------------------------------------ | ---------------------------------------- |
| **ჩემი ზომა**: საუკეთესო ზომა ყველა ბრენდის ზომების ცხრილით                    | `packages/core/src/fit.ts`               |
| **სრული სახე ერთ კლიკში**: მთელი look კალათაში, თითოეული შენს ზომაში           | `apps/web/src/lib/actions.ts`            |
| **ერთი კალათა, ერთი კურიერი**: კალათა იყოფა მაღაზიებად, მიწოდება ერთხელ        | `packages/core/src/cart.ts`              |
| **შენთვის** swipe ფიდი                                                         | `apps/web/src/components/swipe-feed.tsx` |
| კატალოგი ფილტრებით (კატეგორია, მაღაზია, „მხოლოდ ჩემი ზომა“, ძებნა)             | `apps/web/src/app/(shop)/catalog`        |
| გამყიდველის პანელი (შემოსავალი, შეკვეთები, ტოპ პროდუქტები, დაბრუნების ანალიზი) | `apps/web/src/app/seller`                |
| ავტორიზაცია (ელფოსტა + პაროლი, როლები: customer / seller / admin)              | `apps/web/src/lib/auth.ts`               |

## სტეკი

- **Next.js 16** (App Router, Server Components, Server Actions) + **React 19** + **TypeScript** (strict)
- **Tailwind CSS v4**, დიზაინის ტოკენები `packages/ui/src/tokens.css` (ბროწეული `#C4122F`, Unbounded + Noto Sans Georgian)
- **PostgreSQL** + **Drizzle ORM** (ტიპიზებული სქემა, SQL მიგრაციები)
- **Better Auth** (სესიები ბაზაში)
- **Turborepo** + **pnpm workspaces**, **Biome** (lint/format), **Vitest**, GitHub Actions CI
- განთავსება: **Railway** (web სერვისი + Postgres)

## სტრუქტურა

```
apps/
  web/              Next.js: მაღაზია, კალათა, გამყიდველის პანელი, API
packages/
  core/             სუფთა ბიზნეს-ლოგიკა (ზომა, კალათა, ფული) + ტესტები, ფრეიმვორკის გარეშე
  db/               Drizzle სქემა, მიგრაციები (drizzle/), seed
  ui/               დიზაინის ტოკენები და საერთო კომპონენტები (Logo, Button, Garment)
docs/ARCHITECTURE.md
```

## ლოკალურად გაშვება

```bash
corepack enable           # pnpm
pnpm install
cp .env.example .env      # შეცვალე BETTER_AUTH_SECRET
docker compose up -d      # Postgres
pnpm db:migrate && pnpm db:seed
pnpm dev                  # http://localhost:3000
```

Seed ქმნის სადემო გამყიდველს: `seller@molo.ge` / `molo-demo-2026` (მხოლოდ ლოკალურად/დემოსთვის).

## Railway-ზე განთავსება

1. Railway-ზე: **New Project → Deploy from GitHub repo** → აირჩიე ეს რეპო.
2. იმავე პროექტში: **+ New → Database → PostgreSQL**.
3. web სერვისის **Variables**:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `BETTER_AUTH_SECRET` = გრძელი შემთხვევითი სტრიქონი (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` = `https://${{RAILWAY_PUBLIC_DOMAIN}}`
4. **Settings → Networking → Generate Domain**.

`railway.json` თავად აკეთებს build-ს, ყოველ deploy-ზე უშვებს მიგრაციებს (`preDeployCommand`) და ამოწმებს `/api/health`-ს.
სადემო მონაცემებისთვის ერთხელ: `railway run pnpm db:seed` (production-ში საჭიროებს `ALLOW_SEED=1`).

## ბრძანებები

|                                                       |                                        |
| ----------------------------------------------------- | -------------------------------------- |
| `pnpm dev`                                            | დეველოპმენტი                           |
| `pnpm build`                                          | production build                       |
| `pnpm lint` / `pnpm format`                           | Biome                                  |
| `pnpm typecheck`                                      | TypeScript ყველა პაკეტში               |
| `pnpm test`                                           | Vitest                                 |
| `pnpm db:generate`                                    | ახალი მიგრაცია სქემის ცვლილების შემდეგ |
| `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:studio` | ბაზა                                   |

## შემდეგი ნაბიჯები

- გადახდა (BOG / TBC iPay) და შეკვეთის გაფორმება
- გამყიდველის რეგისტრაცია და პროდუქტის ატვირთვა (ფოტოები: Cloudflare R2 / S3)
- „ჩემი ზომის“ პროფილის ფორმა მყიდველისთვის
- swipe-ფიდის არჩევანის შენახვა და რეკომენდაციები
- კურიერის ინტეგრაცია და „მოსინჯე სახლში“ ფლოუ
