import { type Db, schema } from "@kokrochina/db";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function audit(
  db: Db | Tx,
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string,
  data?: unknown,
) {
  await db
    .insert(schema.auditLog)
    .values({ actorId, action, entity, entityId, data: data ?? null });
}

export type { Tx };
