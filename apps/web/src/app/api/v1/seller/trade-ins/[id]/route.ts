import { inspectTradeIn } from "@kokrochina/api";
import { json, route } from "@/server/http";

/** Body: { accept, finalValue?, note? } */
export const POST = route<{ id: string }>(async ({ db, actor, req, params }) =>
  inspectTradeIn(db, actor, params.id, await json(req)),
);
