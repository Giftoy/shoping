import { listMyOrders } from "@kokrochina/api";
import { route } from "@/server/http";

export const GET = route(({ db, actor }) => listMyOrders(db, actor));
