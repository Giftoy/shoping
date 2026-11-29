import { IconSearch } from "@/components/icons";

/** Product search; submits to the catalog. */
export function SearchBox({
  className = "",
  autoFocus,
  defaultValue,
}: {
  className?: string;
  autoFocus?: boolean;
  defaultValue?: string;
}) {
  return (
    <search className={className}>
      <form action="/catalog">
        <label className="flex min-w-0 items-center gap-2 rounded-full border border-transparent bg-card px-4 py-3 focus-within:border-brand/50">
          <IconSearch />
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="პროდუქტის ძებნა…"
            aria-label="ძებნა"
            // biome-ignore lint/a11y/noAutofocus: the search page exists to type a query
            autoFocus={autoFocus}
            defaultValue={defaultValue}
            className="w-full min-w-0 bg-transparent text-base outline-none"
          />
        </label>
      </form>
    </search>
  );
}
