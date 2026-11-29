/** Shown at once when a link is tapped, while the next page is fetched. */
export default function Loading() {
  return (
    <div
      className="wrap grid animate-pulse gap-5 py-6"
      role="status"
      aria-busy="true"
      aria-label="იტვირთება"
    >
      <div className="h-8 w-1/2 rounded-xl bg-card" />
      <div className="flex gap-2.5 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-[84px] w-[78px] flex-none rounded-2xl bg-card" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="grid gap-2">
            <div className="aspect-square rounded-[20px] bg-card" />
            <div className="h-4 w-3/4 rounded bg-card" />
            <div className="h-4 w-1/3 rounded bg-card" />
          </div>
        ))}
      </div>
    </div>
  );
}
