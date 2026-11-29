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

export async function needSeller(): Promise<Actor & { shopId: string }> {
  const actor = await needUser("/seller");
  const shopId = actor.shopIds[0];
  if (!shopId) redirect("/account/sell");
  return { ...actor, shopId };
}

export async function needAdmin(): Promise<Actor> {
  const actor = await needUser("/admin");
  if (actor.role !== "admin") redirect("/");
  return actor;
}
