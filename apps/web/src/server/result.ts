import "server-only";
import { toAppError } from "@kokrochina/api";

export type FormState = { ok?: boolean; error?: string; message?: string } | undefined;

/** Runs a service call from a server action and turns expected errors into form state. */
export async function attempt(fn: () => Promise<unknown>, message?: string): Promise<FormState> {
  try {
    await fn();
    return { ok: true, message };
  } catch (err) {
    const e = toAppError(err);
    if (!e) throw err;
    const first = Array.isArray(e.details)
      ? (e.details[0] as { path?: string; message?: string } | undefined)
      : undefined;
    return { error: first?.message ? `${e.message}: ${first.message}` : e.message };
  }
}
