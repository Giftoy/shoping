/** Shown at once when a menu item is tapped, while the page is fetched. */
export default function Loading() {
  return (
    <div className="grid animate-pulse gap-5" role="status" aria-busy="true" aria-label="იტვირთება">
      <div className="h-8 w-1/3 rounded-xl bg-card" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-[20px] bg-card" />
        ))}
      </div>
      <div className="h-64 rounded-[20px] bg-card" />
    </div>
  );
}
