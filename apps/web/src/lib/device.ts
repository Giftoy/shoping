import "server-only";
import { estimateTradeIn } from "@kokrochina/core";
import { eq, getDb, schema } from "@kokrochina/db";
import { cookies } from "next/headers";
import { getSession } from "./auth";

const COOKIE = "kk_device";

export type MyDevice = { slug: string; name: string; tradeInBase: number; estimate: number };

/** "ჩემი ტელეფონი": signed-in users keep it in the DB, guests in a cookie. */
export async function getMyDevice(): Promise<MyDevice | null> {
  const db = getDb();
  const session = await getSession().catch(() => null);
  let model: typeof schema.deviceModels.$inferSelect | undefined;
  if (session) {
    const row = await db.query.userDevices.findFirst({
      where: eq(schema.userDevices.userId, session.user.id),
      with: { deviceModel: true },
    });
    model = row?.deviceModel;
  }
  if (!model) {
    const slug = (await cookies()).get(COOKIE)?.value;
    if (slug)
      model = await db.query.deviceModels.findFirst({ where: eq(schema.deviceModels.slug, slug) });
  }
  if (!model) return null;
  return {
    slug: model.slug,
    name: model.name,
    tradeInBase: model.tradeInBase,
    estimate: estimateTradeIn(model.tradeInBase, 128, "good"),
  };
}

export async function setMyDevice(slug: string) {
  const db = getDb();
  const model = await db.query.deviceModels.findFirst({
    where: eq(schema.deviceModels.slug, slug),
  });
  if (!model) throw new Error("unknown device");
  (await cookies()).set(COOKIE, slug, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  const session = await getSession().catch(() => null);
  if (session) {
    await db
      .insert(schema.userDevices)
      .values({ userId: session.user.id, deviceModelId: model.id })
      .onConflictDoUpdate({ target: schema.userDevices.userId, set: { deviceModelId: model.id } });
  }
}
