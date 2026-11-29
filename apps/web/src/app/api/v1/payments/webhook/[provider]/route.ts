import { getProvider, handleWebhook, toAppError } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";

/** Bank → us. Signature is verified by the provider adapter; replays are no-ops. */
export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const raw = await req.text();
  try {
    const res = await handleWebhook(getDb(), getProvider(provider), raw, req.headers);
    return Response.json({ data: res });
  } catch (err) {
    const e = toAppError(err);
    if (e)
      return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    console.error(err);
    return Response.json({ error: { code: "INTERNAL" } }, { status: 500 });
  }
}
