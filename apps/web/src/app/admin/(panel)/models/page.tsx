import { listModels } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, labelCls, RowButton } from "@/components/forms";
import { card, PageHead, td, th } from "@/components/panel/shell";
import { createModelAction, updateModelAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ტელეფონის მოდელები" };

export default async function AdminModels() {
  await needAdmin("products");
  const db = getDb();
  const [models, rows] = await Promise.all([
    listModels(db),
    db.query.deviceModels.findMany({ columns: { id: true, slug: true } }),
  ]);
  const idOf = (slug: string) => rows.find((r) => r.slug === slug)?.id ?? "";
  return (
    <>
      <PageHead title="ტელეფონის მოდელები" sub="„ჩემი ტელეფონი“, თავსებადობა და ჩაბარების ფასები" />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>მოდელი</th>
                <th className={th}>slug</th>
                <th className={th}>ჩაბარების საბაზო ფასი (128 GB, იდეალური)</th>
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
                  <td className={td}>
                    <form
                      action={updateModelAction.bind(null, idOf(m.slug))}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        name="tradeInBase"
                        type="number"
                        min={0}
                        step="1"
                        defaultValue={m.tradeInBase / 100}
                        aria-label={`${m.name} ჩაბარების ფასი`}
                        className="w-24 rounded-lg border border-line bg-bg px-2 py-1.5"
                      />
                      <span className="text-muted">₾</span>
                      <RowButton tone="outline">შენახვა</RowButton>
                    </form>
                    {m.tradeInBase === 0 && (
                      <small className="text-muted">ჩასაბარებლად არ მიიღება</small>
                    )}
                    {m.tradeInBase > 0 && (
                      <small className="text-muted">
                        კარგი მდგომარეობა: ~
                        {formatGel(Math.round((m.tradeInBase * 0.85) / 500) * 500)}
                      </small>
                    )}
                  </td>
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
              <input name="brand" required className={field} placeholder="Nova" />
            </label>
            <label className={labelCls}>
              სახელი
              <input name="name" required className={field} placeholder="Nova 13" />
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
            <label className={labelCls}>
              ჩაბარების საბაზო ფასი, ₾
              <input
                name="tradeInBase"
                type="number"
                min={0}
                required
                defaultValue={0}
                className={field}
              />
            </label>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
