import { adminListOrders, can, getShopSettings } from "@kokrochina/api";
import { formatGel, nextStatuses } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, labelCls, RowButton } from "@/components/forms";
import { card, PageHead, Pill } from "@/components/panel/shell";
import { ORDER_ACTION, ORDER_STATUS } from "@/lib/labels";
import { setOrderStatusAction, updateShopAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "მიწოდება / გატანა" };

const toggle =
  "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl bg-card px-4 font-bold";

export default async function AdminDelivery() {
  const actor = await needAdmin("delivery");
  const db = getDb();
  const [shop, active] = await Promise.all([
    getShopSettings(db),
    Promise.all(
      (can(actor, "orders") ? (["paid", "packing", "out_for_delivery"] as const) : []).map(
        (status) => adminListOrders(db, actor, { status, limit: 100 }),
      ),
    ).then((r) => r.flat()),
  ]);
  const groups = [
    { title: "კურიერით მისატანი", list: active.filter((o) => o.fulfillment === "courier") },
    { title: "მაღაზიიდან გასატანი", list: active.filter((o) => o.fulfillment === "pickup") },
  ];

  return (
    <>
      <PageHead title="მიწოდება / გატანა" sub="დღევანდელი სამუშაო და მიწოდების წესები" />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="grid content-start gap-5">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2 text-lg font-bold">
                {g.title} <span className="text-muted">({g.list.length})</span>
              </h2>
              {g.list.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line p-5 text-center text-muted">
                  ცარიელია ✓
                </p>
              ) : (
                <ul className="grid gap-2">
                  {g.list.map((o) => {
                    const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
                    return (
                      <li key={o.id} className={`${card} grid gap-2`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <b>
                            #{o.number} · {o.customerName}
                          </b>
                          <Pill tone={tone}>{label}</Pill>
                        </div>
                        <p className="text-[15px]">
                          {o.items.map((i) => `${i.productName} × ${i.quantity}`).join(", ")}
                        </p>
                        <p className="text-sm text-muted">
                          {o.phone && (
                            <a href={`tel:${o.phone}`} className="font-bold text-brand">
                              {o.phone}
                            </a>
                          )}
                          {o.fulfillment === "courier" && o.address && ` · ${o.address}`} ·{" "}
                          {formatGel(o.total)}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {nextStatuses(o.status).map((s) => (
                            <form key={s} action={setOrderStatusAction.bind(null, o.id, s)}>
                              <RowButton tone={s === "cancelled" ? "outline" : "ink"}>
                                {ORDER_ACTION[s] ?? s}
                              </RowButton>
                            </form>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>

        <section className={`${card} content-start`}>
          <h2 className="mb-3 text-lg font-bold">მიწოდების და გადახდის წესები</h2>
          <ActionForm action={updateShopAction} submit="შენახვა" className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <label className={labelCls}>
                კურიერის ფასი, ₾
                <input
                  name="deliveryFee"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  defaultValue={shop.deliveryFee / 100}
                  className={field}
                />
              </label>
              <label className={labelCls}>
                უფასო, ₾-დან
                <input
                  name="freeDeliveryFrom"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  defaultValue={shop.freeDeliveryFrom / 100}
                  className={field}
                />
              </label>
            </div>
            <label className={labelCls}>
              კურიერის შენიშვნა
              <input
                name="courierNote"
                maxLength={160}
                defaultValue={shop.courierNote}
                className={field}
              />
            </label>
            <label className={toggle}>
              მაღაზიიდან გატანა
              <input
                type="checkbox"
                name="pickupEnabled"
                defaultChecked={shop.pickupEnabled}
                className="size-5"
              />
            </label>
            <label className={labelCls}>
              გატანის მისამართი
              <input
                name="pickupAddress"
                maxLength={200}
                defaultValue={shop.pickupAddress}
                className={field}
              />
            </label>
            <label className={labelCls}>
              სამუშაო საათები
              <input
                name="pickupHours"
                maxLength={100}
                defaultValue={shop.pickupHours}
                className={field}
              />
            </label>
            <label className={toggle}>
              განვადება
              <input
                type="checkbox"
                name="installmentEnabled"
                defaultChecked={shop.installmentEnabled}
                className="size-5"
              />
            </label>
            <label className={labelCls}>
              განვადების ვადა, თვე
              <input
                name="installmentMonths"
                type="number"
                min={3}
                max={48}
                defaultValue={shop.installmentMonths}
                className={field}
              />
            </label>
            <label className={toggle}>
              საბანკო გადარიცხვა
              <input
                type="checkbox"
                name="transferEnabled"
                defaultChecked={shop.transferEnabled}
                className="size-5"
              />
            </label>
            <label className={labelCls}>
              ანგარიშის რეკვიზიტები (ჩანს შეკვეთის შემდეგ)
              <textarea
                name="transferDetails"
                rows={3}
                maxLength={400}
                defaultValue={shop.transferDetails}
                placeholder="მიმღები, IBAN, დანიშნულება: შეკვეთის ნომერი"
                className={field}
              />
            </label>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
