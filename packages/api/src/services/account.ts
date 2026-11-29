import { type Db, eq, schema } from "@kokrochina/db";
import { type Actor, requireUser } from "../actor";
import { ProfileUpdate } from "../schemas";

const { user } = schema;

export async function updateProfile(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireUser(actor);
  const patch = ProfileUpdate.parse(raw);
  const [u] = await db.update(user).set(patch).where(eq(user.id, a.userId)).returning({
    id: user.id,
    name: user.name,
    phone: user.phone,
  });
  return u;
}
