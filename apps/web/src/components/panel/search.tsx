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
        type="search"
        placeholder="ძებნა…"
        aria-label="ძებნა"
        className="min-h-11 flex-[1_1_100%] rounded-full border border-line bg-bg px-4 sm:flex-[1_1_12rem]"
      />
      {statuses && (
        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="სტატუსი"
          className="min-h-11 flex-1 rounded-full border border-line bg-bg px-3 sm:flex-none"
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
        className="min-h-11 cursor-pointer rounded-full bg-brand px-5 font-bold text-white"
      >
        ძებნა
      </button>
    </form>
  );
}

export const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
