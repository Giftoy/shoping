import { getDb, sql } from "@kokrochina/db";

export const dynamic = "force-dynamic";

/**
 * Deployment self-check. Reports which piece is missing without revealing any secret values:
 * env vars present, database reachable, migrations applied.
 */
export async function GET() {
  const env = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    BETTER_AUTH_SECRET: Boolean(process.env.BETTER_AUTH_SECRET),
    BETTER_AUTH_URL: Boolean(
      process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? process.env.APP_URL,
    ),
  };
  let database: "ok" | "unreachable" | "not_migrated" = "unreachable";
  if (env.DATABASE_URL) {
    try {
      const rows = await getDb().execute(sql`select to_regclass('public.products') as t`);
      database = (rows as unknown as Array<{ t: string | null }>)[0]?.t ? "ok" : "not_migrated";
    } catch {
      database = "unreachable";
    }
  }
  const ok = database === "ok" && env.BETTER_AUTH_SECRET && env.BETTER_AUTH_URL;
  return Response.json({ ok, database, env }, { status: ok ? 200 : 503 });
}
