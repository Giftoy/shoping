import { applyStaffInvite } from "@kokrochina/api";
import "server-only";
import { eq, getDb, schema } from "@kokrochina/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";

const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const auth = betterAuth({
  // Laravel Cloud sets NEXT_PUBLIC_SITE_URL to the app's URL; BETTER_AUTH_URL wins when set.
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? process.env.APP_URL,
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "customer", input: false },
      phone: { type: "string", required: false, input: true },
      banned: { type: "boolean", defaultValue: false, input: false },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  rateLimit: { enabled: true, window: 60, max: 30 },
  databaseHooks: {
    user: {
      create: {
        // Bootstrap: emails listed in ADMIN_EMAILS become admins on sign-up.
        before: async (u) => {
          return {
            data: {
              ...u,
              role: adminEmails().includes(u.email.toLowerCase()) ? "admin" : "customer",
            },
          };
        },
      },
    },
    session: {
      create: {
        // Banned users cannot sign in; emails listed in ADMIN_EMAILS become admins on sign-in
        // too, so an account created before the variable was set is promoted.
        before: async (s) => {
          const u = await getDb().query.user.findFirst({
            where: eq(schema.user.id, s.userId),
            columns: { banned: true, email: true, role: true },
          });
          if (u?.banned) return false;
          // A team invitation waiting for this email becomes the account's role.
          if (u && u.role === "customer") await applyStaffInvite(getDb(), s.userId, u.email);
          if (u && u.role !== "admin" && adminEmails().includes(u.email.toLowerCase())) {
            await getDb()
              .update(schema.user)
              .set({ role: "admin" })
              .where(eq(schema.user.id, s.userId));
          }
          return { data: s };
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
