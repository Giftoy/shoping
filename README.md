# კოკროჭინა

ქართული ტელეფონის მაღაზიები ერთ დახლზე, შენს ტელეფონზე მორგებული.
Multi-vendor marketplace for phones and accessories: many shops, one cart, one courier.

## რა არის აწყობილი

| ფუნქცია                                                                                   | სად                                                         |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **ჩემი ტელეფონი**: ყველა ქეისზე, მინაზე და საათზე ჩანს, ერგება თუ არა                     | `packages/core/src/compat.ts`, `apps/web/src/lib/device.ts` |
| **ძველის ჩაბარება**: კალკულატორი, კრედიტი კალათაში, ჩაბარებები გამყიდველის პანელში        | `packages/core/src/tradein.ts`                              |
| **შედარება**: სამამდე ტელეფონი გვერდიგვერდ, საუკეთესო მნიშვნელობა მონიშნულია              | `packages/core/src/compare.ts`, `/compare`                  |
| **მზა ნაკრებები**: ტელეფონი და აქსესუარები სხვადასხვა მაღაზიიდან ერთ კლიკში               | `apps/web/src/lib/actions.ts`                               |
| **შემოწმებული მეორადი**: ბატარეის მდგომარეობა და 6 თვიანი გარანტია                        | `products.battery_health`                                   |
| **ერთი კალათა, ერთი კურიერი**: კალათა იყოფა მაღაზიებად, მიწოდება ერთხელ                   | `packages/core/src/cart.ts`                                 |
| კატალოგი ფილტრებით (კატეგორია, მაღაზია, მდგომარეობა, „მხოლოდ ჩემს ტელეფონზე“, ძებნა)      | `apps/web/src/app/(shop)/catalog`                           |
| გამყიდველის პანელი (შემოსავალი, შეკვეთები, ჩაბარებები, დაბრუნებები, თავსებადობის ანალიზი) | `apps/web/src/app/seller`                                   |
| ავტორიზაცია (ელფოსტა + პაროლი, როლები: customer / seller / admin)                         | `apps/web/src/lib/auth.ts`                                  |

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
  web/              Next.js: მაღაზია, შედარება, კალათა, გამყიდველის პანელი, API
packages/
  api/              სერვისების ფენა: ვალიდაცია (Zod), როლები, შეკვეთები, გადახდები + ინტეგრაციული ტესტები
  core/             სუფთა ბიზნეს-ლოგიკა (თავსებადობა, ჩაბარება, შედარება, კალათა, ფული) + ტესტები
  db/               Drizzle სქემა, მიგრაციები (drizzle/), seed
  ui/               დიზაინის ტოკენები და საერთო კომპონენტები (Logo, Button, DeviceArt)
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

Seed ქმნის სადემო გამყიდველს: `seller@kokrochina.ge` / `kokrochina-demo-2026` (მხოლოდ ლოკალურად/დემოსთვის).

## Railway-ზე განთავსება

1. Railway-ზე: **New Project → Deploy from GitHub repo** → აირჩიე ეს რეპო.
2. იმავე პროექტში: **+ New → Database → PostgreSQL**.
3. web სერვისის **Variables**:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `BETTER_AUTH_SECRET` = გრძელი შემთხვევითი სტრიქონი (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` = `https://${{RAILWAY_PUBLIC_DOMAIN}}`
   - `PAYMENT_WEBHOOK_SECRET` = გრძელი შემთხვევითი სტრიქონი
   - `ALLOW_TEST_PAYMENTS` = `1` (სანამ ბანკი არ არის მიერთებული; ამის შემდეგ წაშალე)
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

- BOG / TBC adapter-ები (`PaymentProvider`), როცა merchant გასაღებები გვექნება
- გამყიდველის რეგისტრაცია და პროდუქტის ატვირთვა თავსებად მოდელებთან ერთად (ფოტოები: Cloudflare R2 / S3)
- ჩაბარების ფლოუ კურიერისთვის (შემოწმება, საბოლოო ფასის დადასტურება)
- ფასის დაკლების შეტყობინებები სასურველებზე
