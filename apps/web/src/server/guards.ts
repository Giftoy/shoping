import "server-only";
import { type Actor, can } from "@kokrochina/api";
import type { StaffPermission } from "@kokrochina/db/schema";
import { redirect } from "next/navigation";
import { getActor } from "./actor";

/** Page-level guards: redirect instead of throwing, so people land somewhere useful. */
export async function needUser(next: string): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect(`/sign-in?next=${encodeURIComponent(next)}` as "/");
  return actor;
}

/**
 * The admin panel. The owner sees everything; staff only the areas they were given
 * (`area`), and pages without an area are the owner's alone. Shoppers land on the shop.
 */
export async function needAdmin(area?: StaffPermission | "panel"): Promise<Actor> {
  const actor = await needUser("/admin");
  if (!can(actor, "panel")) redirect("/");
  if (!can(actor, area)) redirect("/admin?denied=1" as "/");
  return actor;
}
