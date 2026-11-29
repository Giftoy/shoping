import { DeviceArt } from "@kokrochina/ui";
import { mediaUrl } from "@/lib/site";

type Visual = {
  name: string;
  art: Parameters<typeof DeviceArt>[0]["kind"];
  color: string;
  images?: { mediaId: string }[];
};

/** The product's cover photo, or its illustration until a photo is uploaded. */
export function ProductVisual({
  product,
  background,
  eager = false,
}: {
  product: Visual;
  background?: "transparent";
  eager?: boolean;
}) {
  const cover = product.images?.[0];
  if (!cover) return <DeviceArt kind={product.art} color={product.color} background={background} />;
  return (
    // biome-ignore lint/performance/noImgElement: images are served pre-sized from /media
    <img
      src={mediaUrl(cover.mediaId)}
      alt={product.name}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="h-full w-full object-cover"
    />
  );
}
