import { adminListOrders } from "@kokrochina/api";
import { query, route } from "@/server/http";

/** GET ?q=&status=&limit=&offset= — every order, newest first. */
export const GET = route(({ db, actor, req }) => adminListOrders(db, actor, query(req)));
