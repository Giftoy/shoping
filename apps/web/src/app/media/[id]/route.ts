import { getMedia } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";

/** Serves uploaded images. Ids are random and never reused, so responses cache forever. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const m = await getMedia(getDb(), (await ctx.params).id);
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.bytes), {
    headers: {
      "Content-Type": m.mime,
      "Content-Length": String(m.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
