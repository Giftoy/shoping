import { can, listMyOrders } from "@kokrochina/api";
import { eq, getDb, schema } from "@kokrochina/db";
import { cache } from "react";
import type { AccountSummary } from "@/components/account-menu";
import { readFavorites } from "@/lib/cart";
import { getMyDevice } from "@/lib/device";
import { needUser } from "./guards";

/** Who is signed in and a one-line status for each account section. */
export const getAccountSummary = cache(async (): Promise<AccountSummary> => {
  const actor = await needUser("/account");
  const db = getDb();
  const [me, orders, device, favorites] = await Promise.all([
    db.query.user.findFirst({ where: eq(schema.user.id, actor.userId) }),
    listMyOrders(db, actor),
    getMyDevice(),
    readFavorites(),
  ]);
  return {
    name: me?.name || "მომხმარებელი",
    email: me?.email ?? "",
    orders: orders.length,
    device: device?.name,
    favorites: favorites.length,
    admin: can(actor, "panel"),
  };
});
