import "server-only";
import { getSiteContent } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { cache } from "react";

/** Editable site content (hero, promises, contacts, SEO defaults), read once per request. */
export const getSite = cache(() => getSiteContent(getDb()));

/** Public base URL: set explicitly, or provided by the host (Laravel Cloud / Railway). */
export function siteUrl() {
  const raw =
    process.env.BETTER_AUTH_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.APP_URL ??
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

export const mediaUrl = (id: string) => `/media/${id}`;
