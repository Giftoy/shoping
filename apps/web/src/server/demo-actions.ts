"use server";
import { DEMO_VIEWER } from "@kokrochina/db/seed";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Signs in as the public read-only demo admin and opens the admin panel. */
export async function demoSignInAction() {
  try {
    await auth.api.signInEmail({
      body: { email: DEMO_VIEWER.email, password: DEMO_VIEWER.password },
      headers: await headers(),
    });
  } catch {
    redirect("/admin/login?demo=unavailable" as "/");
  }
  redirect("/admin");
}
