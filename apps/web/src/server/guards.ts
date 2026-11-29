import "server-only";
import type { Actor } from "@kokrochina/api";
import { redirect } from "next/navigation";
import { getActor } from "./actor";

/** Page-level guards: redirect instead of throwing, so people land somewhere useful. */
export async function needUser(next: string): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect(`/sign-in?next=${encodeURIComponent(next)}` as "/");
  return actor;
}

/** Only accounts with the admin role get in; everyone else lands on the shop. */
export async function needAdmin(): Promise<Actor> {
  const actor = await needUser("/admin");
  if (actor.role !== "admin") redirect("/");
  return actor;
}
