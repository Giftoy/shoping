import { listModels } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, labelCls } from "@/components/forms";
import { card, PageHead, td, th } from "@/components/panel/shell";
import { createModelAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ტელეფონის მოდელები" };

export default async function AdminModels() {
  await needAdmin("products");
  const db = getDb();
  const [models, rows] = await Promise.all([
    listModels(db),
    db.query.deviceModels.findMany({ columns: { id: true, slug: true } }),
  ]);
  const _idOf = (slug: string) => rows.find((r) => r.slug === slug)?.id ?? "";
  return (
    <>
      <PageHead title="ტელეფონის მოდელები" sub="„ჩემი ტელეფონი“ და აქსესუარების თავსებადობა" />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>მოდელი</th>
                <th className={th}>slug</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.slug}>
                  <td className={td}>
                    <b>{m.name}</b>
                    <br />
                    <span className="text-muted">{m.brand}</span>
                  </td>
                  <td className={`${td} text-muted`}>{m.slug}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className={`${card} h-fit`}>
          <h3 className="mb-3 font-bold">ახალი მოდელი</h3>
          <ActionForm action={createModelAction} submit="დამატება">
            <label className={labelCls}>
              ბრენდი
              <input name="brand" required className={field} placeholder="Apple" />
            </label>
            <label className={labelCls}>
              სახელი
              <input name="name" required className={field} placeholder="iPhone 17" />
            </label>
            <label className={labelCls}>
              slug
              <input
                name="slug"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                className={field}
                placeholder="nova-13"
              />
            </label>
            <input type="hidden" name="tradeInBase" value="0" />
          </ActionForm>
        </section>
      </div>
    </>
  );
}
