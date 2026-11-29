import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Link without background prefetching. Every page here is rendered per request, so
 * prefetching dozens of visible links at once (and again after each cart or form action)
 * queued up on the server and made taps feel dead on phones. Pages load on tap instead,
 * with the loading screen shown right away.
 */
export default function Link<RouteType>(props: ComponentProps<typeof NextLink<RouteType>>) {
  return <NextLink<RouteType> prefetch={false} {...props} />;
}
