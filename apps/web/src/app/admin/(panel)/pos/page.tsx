import { listRegisterItems, registerDay } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { PosRegister } from "@/components/admin/pos-register";
import Link from "@/components/link";
import { PageHead } from "@/components/panel/shell";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "სალარო" };
export const dynamic = "force-dynamic";

export default async function PosPage() {
  const actor = await needAdmin("sales");
  const db = getDb();
  const [items, today] = await Promise.all([listRegisterItems(db, actor), registerDay(db, actor)]);
  return (
    <div className="max-lg:pb-24">
      <PageHead
        title="სალარო"
        sub="მაღაზიაში გაყიდვა: აირჩიე ნივთები და გადახდის ტიპი"
        action={
          <Link
            href="/admin/pos/day"
            className="rounded-full bg-card px-4 py-2 text-[15px] font-bold"
          >
            დღეს: {formatGel(today.totals.all)} · {today.totals.count} გაყიდვა →
          </Link>
        }
      />
      <PosRegister items={items} readOnly={actor.readOnly} />
    </div>
  );
}
