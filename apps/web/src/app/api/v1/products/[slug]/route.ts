import { getProductBySlug } from "@kokrochina/api";
import { route } from "@/server/http";

export const GET = route<{ slug: string }>(({ db, params }) => getProductBySlug(db, params.slug));
