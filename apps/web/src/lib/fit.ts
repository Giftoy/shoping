import "server-only";
import { bestFit, type Measurements, type SizeRow } from "@molo/core";
import { eq, getDb, schema } from "@molo/db";
import { getSession } from "./auth";

export type FitProfile = Measurements & { label: string; isDefault: boolean };

/** Shown to guests until they enter their own measurements (matches the "M · 38" demo). */
const GUEST: FitProfile = {
  chestCm: 90,
  waistCm: 72,
  hipsCm: 98,
  label: "M · 38",
  isDefault: true,
};

export async function getFitProfile(): Promise<FitProfile> {
  const session = await getSession().catch(() => null);
  if (!session) return GUEST;
  const row = await getDb().query.fitProfiles.findFirst({
    where: eq(schema.fitProfiles.userId, session.user.id),
  });
  if (!row) return GUEST;
  return {
    chestCm: row.chestCm ?? undefined,
    waistCm: row.waistCm ?? undefined,
    hipsCm: row.hipsCm ?? undefined,
    label: `${row.chestCm ?? "?"}/${row.waistCm ?? "?"}/${row.hipsCm ?? "?"} სმ`,
    isDefault: false,
  };
}

export function fitFor(profile: Measurements, chart: SizeRow[]) {
  return bestFit(profile, chart);
}
