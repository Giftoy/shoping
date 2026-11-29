import { RowButton } from "@/components/forms";
import { ImageUpload } from "@/components/image-upload";
import {
  moveProductImageAction,
  removeProductImageAction,
  uploadProductImagesAction,
} from "@/server/admin-actions";

/** Product photos in the admin: the first one is the cover. */
export function PhotoGrid({ productId, ids }: { productId: string; ids: string[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {ids.map((id, i) => (
        <figure key={id} className="m-0 grid gap-1.5">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-card">
            {/* biome-ignore lint/performance/noImgElement: served pre-sized from /media */}
            <img src={`/media/${id}`} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute top-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-bg">
                მთავარი
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {i > 0 && (
              <form action={moveProductImageAction.bind(null, productId, id, "up")}>
                <RowButton tone="outline">←</RowButton>
              </form>
            )}
            {i < ids.length - 1 && (
              <form action={moveProductImageAction.bind(null, productId, id, "down")}>
                <RowButton tone="outline">→</RowButton>
              </form>
            )}
            <form action={removeProductImageAction.bind(null, productId, id)}>
              <RowButton tone="outline">წაშლა</RowButton>
            </form>
          </div>
        </figure>
      ))}
      {ids.length < 12 && <ImageUpload action={uploadProductImagesAction.bind(null, productId)} />}
    </div>
  );
}
