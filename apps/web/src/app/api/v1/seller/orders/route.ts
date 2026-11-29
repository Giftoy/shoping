import { AppError, listShopOrders, type OrderStatus } from "@kokrochina/api";
import { query, route } from "@/server/http";

export const GET = route(({ db, actor, req }) => {
  const q = query(req);
  const shopId = q.shopId ?? actor?.shopIds[0];
  if (!shopId) throw new AppError("VALIDATION", "shopId სავალდებულოა");
  return listShopOrders(db, actor, shopId, q.status as OrderStatus | undefined);
});
