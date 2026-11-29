/** GET search + status filter for admin lists (plain form, works without JS). */
export function ListFilter({
  action,
  q,
  status,
  statuses,
}: {
  action: string;
  q?: string;
  status?: string;
  statuses?: Array<[string, string]>;
}) {
  return (
    <form action={action} className="mb-4 flex flex-wrap gap-2">
      <input
        name="q"
        defaultValue={q}
        placeholder="ძებნა…"
        className="min-h-10 flex-1 rounded-full border border-line bg-bg px-4"
      />
      {statuses && (
        <select
          name="status"
          defaultValue={status ?? ""}
          className="min-h-10 rounded-full border border-line bg-bg px-3"
        >
          {statuses.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      )}
      <button
        type="submit"
        className="min-h-10 cursor-pointer rounded-full bg-ink px-4 font-bold text-bg"
      >
        ძებნა
      </button>
    </form>
  );
}

export const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
