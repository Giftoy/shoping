"use server";
import { updateProfile } from "@kokrochina/api";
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
