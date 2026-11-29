import { listModels } from "@kokrochina/api";
import { route } from "@/server/http";

export const GET = route(({ db }) => listModels(db));
