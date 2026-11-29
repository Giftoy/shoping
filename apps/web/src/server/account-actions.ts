"use server";
import { applyForShop, type ShopApplication, updateProfile } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { getActor } from "./actor";
import { attempt, type FormState } from "./result";

export async function updateProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const phone = String(form.get("phone") ?? "").trim();
  const res = await attempt(
    async () =>
      updateProfile(getDb(), await getActor(), {
        name: String(form.get("name") ?? ""),
        ...(phone ? { phone } : {}),
      }),
    "შენახულია",
  );
  revalidatePath("/account", "layout");
  return res;
}

export async function applyForShopAction(_: FormState, form: FormData): Promise<FormState> {
  const input: ShopApplication = {
    name: String(form.get("name") ?? ""),
    slug: String(form.get("slug") ?? "").toLowerCase(),
    phone: String(form.get("phone") ?? ""),
    legalId: String(form.get("legalId") ?? ""),
    description: String(form.get("description") ?? "") || undefined,
  };
  const res = await attempt(
    async () => applyForShop(getDb(), await getActor(), input),
    "განაცხადი მიღებულია",
  );
  revalidatePath("/account", "layout");
  return res;
}
