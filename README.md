# კოკროჭინა

ტელეფონებისა და აქსესუარების ონლაინ მაღაზია, შენს ტელეფონზე მორგებული.
Online store for phones and accessories: one shop, customer accounts, a full admin panel.

## რა არის აწყობილი

| ფუნქცია                                                                                                      | სად                                                         |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| **ჩემი ტელეფონი**: ყველა ქეისზე, მინაზე და საათზე ჩანს, ერგება თუ არა                                        | `packages/core/src/compat.ts`, `apps/web/src/lib/device.ts` |
| **ძველის ჩაბარება**: კალკულატორი, კრედიტი კალათაში, ჩაბარებები ადმინ პანელში                                 | `packages/core/src/tradein.ts`                              |
| **შედარება**: სამამდე ტელეფონი გვერდიგვერდ, საუკეთესო მნიშვნელობა მონიშნულია                                 | `packages/core/src/compare.ts`, `/compare`                  |
| **მზა ნაკრებები**: ტელეფონი და აქსესუარები ერთ კლიკში                                                        | `apps/web/src/lib/actions.ts`                               |
| **შემოწმებული მეორადი**: ბატარეის მდგომარეობა და 6 თვიანი გარანტია                                           | `products.battery_health`                                   |
| **კალათა და გაფორმება**: ფასი და მარაგი სერვერზე მოწმდება, ერთი მიწოდება                                     | `packages/core/src/cart.ts`                                 |
| კატალოგი ფილტრებით (კატეგორია, მდგომარეობა, „მხოლოდ ჩემს ტელეფონზე“, ძებნა)                                  | `apps/web/src/app/(shop)/catalog`                           |
| **მომხმარებლის რეგისტრაცია** და პირადი კაბინეტი (შეკვეთები, ჩემი ტელეფონი, პროფილი)                          | `apps/web/src/app/(shop)/account`                           |
| **ადმინ პანელი**: მიმოხილვა, შეკვეთების სტატუსები, პროდუქტები და მარაგი, ჩაბარებები, მომხმარებლები, მოდელები | `apps/web/src/app/admin`                                    |
| ავტორიზაცია (ელფოსტა + პაროლი, როლები: customer / admin, დაბლოკვა)                                           | `apps/web/src/lib/auth.ts`                                  |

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
  web/              Next.js: მაღაზია, კაბინეტი, ადმინ პანელი, API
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

Seed ქმნის სადემო ადმინს: `admin@kokrochina.ge` / `kokrochina-admin-2026` (მხოლოდ ლოკალურად/დემოსთვის).

### დემო მონაცემები და დემო შესვლა

როცა მაღაზია ცარიელია (არც პროდუქტი, არც მოდელი), საიტი ჩართვისას თავად ავსებს დემო პროდუქტებით,
შეკვეთებით და ქმნის **დემო ადმინს** (`demo@kokrochina.ge`). შესვლის გვერდზე და footer-ში არის ღილაკი
„დემო ადმინად შესვლა“: ადმინ პანელს ყველაფერს აჩვენებს, მაგრამ ცვლილებებს არ ინახავს. დემო შევსების
გამოსართავად დააყენე `SEED_DEMO=0`.

### ადმინ პანელი

`/admin` (ან ზედა მენიუში „ადმინი“): შეკვეთები, პროდუქტები და მარაგი, პროდუქტის რედაქტირება
ფოტოებით და SEO-თი, „საიტი და SEO“ (ჰერო, უპირატესობები, კონტაქტი, გაზიარების სურათი),
ჩაბარებები, მომხმარებლები, ტელეფონის მოდელები. ფოტოები ინახება ბაზაში (`media` ცხრილი) და
იტვირთება ბრაუზერში შემცირებული (≤1600px WebP). `/sitemap.xml` და `/robots.txt` ავტომატურია.

### ვინ არის ადმინი

ახალი რეგისტრაცია ყოველთვის მყიდველია. შენი ელფოსტა ჩაწერე `ADMIN_EMAILS` ცვლადში (მძიმით გამოყოფილი სია):
ამ ელფოსტით რეგისტრაციისას ანგარიში ავტომატურად ადმინი ხდება. შემდეგ სხვებს როლს ადმინ პანელიდან
(„მომხმარებლები“) შეცვლი.

## Laravel Cloud-ზე განთავსება

1. **Infrastructure** canvas-ზე დაამატე **Postgres** ბაზა და მიაბი გარემოს: Cloud თავად ჩაწერს `DATABASE_URL`-ს.
2. **Settings → Environment variables**:
   - `BETTER_AUTH_SECRET` = გრძელი შემთხვევითი სტრიქონი (`openssl rand -base64 32`)
   - `ADMIN_EMAILS` = შენი ელფოსტა
   - `PAYMENT_WEBHOOK_SECRET` = გრძელი შემთხვევითი სტრიქონი
   - `ALLOW_TEST_PAYMENTS` = `1` (სანამ ბანკი არ არის მიერთებული)
   - `CI` = `true`
   - `BETTER_AUTH_URL` არ არის აუცილებელი: Cloud-ის `NEXT_PUBLIC_SITE_URL` გამოიყენება
3. **Build commands**:

   ```sh
   corepack enable
   pnpm install --frozen-lockfile
   pnpm build --filter=@kokrochina/web...
   ```
4. Deploy და start command-ები ცარიელი დატოვე: `pnpm start` ჯერ მიგრაციებს უშვებს, მერე `next start`-ს (`PORT`-ს თავად კითხულობს).
5. Redeploy. შემოწმება: `/api/health` აჩვენებს, რა აკლია (`database`: `ok` / `unreachable` / `not_migrated`, და რომელი ცვლადია დაყენებული).

## Railway-ზე განთავსება

1. Railway-ზე: **New Project → Deploy from GitHub repo** → აირჩიე ეს რეპო.
2. იმავე პროექტში: **+ New → Database → PostgreSQL**.
3. web სერვისის **Variables**:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `BETTER_AUTH_SECRET` = გრძელი შემთხვევითი სტრიქონი (`openssl rand -base64 32`)
   - `BETTER_AUTH_URL` = `https://${{RAILWAY_PUBLIC_DOMAIN}}`
   - `PAYMENT_WEBHOOK_SECRET` = გრძელი შემთხვევითი სტრიქონი
   - `ALLOW_TEST_PAYMENTS` = `1` (სანამ ბანკი არ არის მიერთებული; ამის შემდეგ წაშალე)
   - `ADMIN_EMAILS` = შენი ელფოსტა (ამით დარეგისტრირდები ადმინად)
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
- პროდუქტის ფოტოების ატვირთვა (Cloudflare R2 / S3) და პროდუქტის რედაქტირების გვერდი
- SMS / ელფოსტის შეტყობინებები შეკვეთის სტატუსზე
- ფასის დაკლების შეტყობინებები სასურველებზე
