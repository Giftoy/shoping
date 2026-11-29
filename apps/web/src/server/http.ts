import "server-only";
import { type Actor, toAppError } from "@kokrochina/api";
import { type Db, getDb } from "@kokrochina/db";
import { headers } from "next/headers";
import { getActor } from "./actor";
import { rateLimit } from "./rate-limit";

type Ctx<P> = { db: Db; actor: Actor | null; req: Request; params: P };

/**
 * Wraps a /api/v1 handler: rate limit, actor resolution, JSON body parsing,
 * and one error shape: { error: { code, message, details? } }.
 */
export function route<P = Record<string, string>>(
  fn: (ctx: Ctx<P>) => Promise<unknown>,
  opts: { limit?: number; windowMs?: number; status?: number } = {},
) {
  return async (req: Request, ctx: { params: Promise<P> }) => {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
    const rl = rateLimit(
      `${ip}:${new URL(req.url).pathname}:${req.method}`,
      opts.limit ?? 120,
      opts.windowMs ?? 60_000,
    );
    if (!rl.ok) {
      return Response.json(
        { error: { code: "RATE_LIMITED", message: "ძალიან ბევრი მოთხოვნა, სცადე ცოტა ხანში" } },
        { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
      );
    }
    try {
      const data = await fn({
        db: getDb(),
        actor: await getActor(),
        req,
        params: await ctx.params,
      });
      return Response.json({ data }, { status: opts.status ?? 200 });
    } catch (err) {
      const e = toAppError(err);
      if (e)
        return Response.json(
          { error: { code: e.code, message: e.message, details: e.details } },
          { status: e.status },
        );
      console.error(err);
      return Response.json(
        { error: { code: "INTERNAL", message: "სერვერის შეცდომა" } },
        { status: 500 },
      );
    }
  };
}

export async function json(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export const query = (req: Request) => Object.fromEntries(new URL(req.url).searchParams);
