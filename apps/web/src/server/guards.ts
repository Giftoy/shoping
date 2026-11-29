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

/** The admin panel has its own entrance at /admin/login; shoppers never see a link to it. */
export async function needAdmin(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect("/admin/login");
  if (actor.role !== "admin") redirect("/admin/login?denied=1" as "/");
  return actor;
}
