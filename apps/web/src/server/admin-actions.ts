"use server";
import {
  createDeviceModel,
  setProductPublished,
  setShopStatus,
  setUserBanned,
  setUserRole,
  updateDeviceModel,
} from "@kokrochina/api";
import { lari } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { getActor } from "./actor";
import { attempt, type FormState } from "./result";

const done = () => revalidatePath("/admin", "layout");

export async function setShopStatusAction(
  shopId: string,
  status: "active" | "suspended" | "pending",
) {
  await setShopStatus(getDb(), await getActor(), shopId, { status });
  done();
}

export async function setUserRoleAction(userId: string, form: FormData) {
  await setUserRole(getDb(), await getActor(), userId, { role: form.get("role") });
  done();
}

export async function setUserBannedAction(userId: string, banned: boolean) {
  await setUserBanned(getDb(), await getActor(), userId, { banned });
  done();
}

export async function setProductPublishedAction(productId: string, published: boolean) {
  await setProductPublished(getDb(), await getActor(), productId, published);
  done();
}

export async function createModelAction(_: FormState, form: FormData): Promise<FormState> {
  const res = await attempt(
    async () =>
      createDeviceModel(getDb(), await getActor(), {
        slug: String(form.get("slug") ?? "").toLowerCase(),
        brand: String(form.get("brand") ?? ""),
        name: String(form.get("name") ?? ""),
        tradeInBase: lari(Number(form.get("tradeInBase") ?? 0)),
      }),
    "მოდელი დაემატა",
  );
  done();
  return res;
}

export async function updateModelAction(id: string, form: FormData) {
  await updateDeviceModel(
    getDb(),
    await getActor(),
    id,
    lari(Number(form.get("tradeInBase") ?? 0)),
  );
  done();
}
