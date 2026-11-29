/** Hosted Postgres (Laravel Cloud, Neon, ...) rejects plaintext connections; local/dev databases don't use TLS. */
export function sslFor(url: string): { ssl?: "require" } {
  try {
    const u = new URL(url);
    if (u.searchParams.has("sslmode") || u.searchParams.has("ssl")) return {};
    if (["localhost", "127.0.0.1", "::1", "postgres", "db"].includes(u.hostname)) return {};
    if (u.hostname === "build-placeholder") return {};
    return { ssl: "require" };
  } catch {
    return {};
  }
}
