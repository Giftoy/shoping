import "server-only";
import { type Actor, loadActor } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { cache } from "react";
import { getSession } from "@/lib/auth";

/** The current caller as the service layer sees it (cached per request). */
export const getActor = cache(async (): Promise<Actor | null> => {
  const session = await getSession().catch(() => null);
  return loadActor(getDb(), session?.user as { id: string; role?: string } | undefined);
});
