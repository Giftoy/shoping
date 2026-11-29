import { searchProducts } from "@kokrochina/api";
import { query, route } from "@/server/http";

export const GET = route(({ db, req }) => searchProducts(db, query(req)));
