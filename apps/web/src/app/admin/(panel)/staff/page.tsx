import { listStaff } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, labelCls, RowButton } from "@/components/forms";
import { card, PageHead, Pill } from "@/components/panel/shell";
import {
  cancelInviteAction,
  inviteStaffAction,
  removeStaffAction,
  updateStaffAction,
} from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "თანამშრომლები" };

export const PERMS = [
  ["sales", "სალარო (მაღაზიაში გაყიდვა)"],
  ["orders", "შეკვეთები"],
  ["products", "პროდუქტები, კატეგორიები, ფასდაკლებები"],
  ["delivery", "მიწოდება / გატანა"],
  ["reports", "ანგარიშები"],
] as const;

function RoleFields({ role, perms }: { role?: string; perms?: string[] }) {
  return (
    <>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-bold">როლი</legend>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-brand has-[:checked]:bg-blush/40">
          <input
            type="radio"
            name="role"
            value="staff"
            defaultChecked={role !== "admin"}
            className="mt-1 size-4"
          />
          <span>
            <b className="block">თანამშრომელი</b>
            <small className="text-muted">ხედავს მხოლოდ მონიშნულ განყოფილებებს</small>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-brand has-[:checked]:bg-blush/40">
          <input
            type="radio"
            name="role"
            value="admin"
            defaultChecked={role === "admin"}
            className="mt-1 size-4"
          />
          <span>
            <b className="block">ადმინისტრატორი</b>
            <small className="text-muted">სრული წვდომა, თანამშრომლების მართვის ჩათვლით</small>
          </span>
        </label>
      </fieldset>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1 text-sm font-bold">თანამშრომლის უფლებები</legend>
        {PERMS.map(([v, l]) => (
          <label key={v} className="flex cursor-pointer items-center gap-2.5 text-[15px]">
            <input
              type="checkbox"
              name="permissions"
              value={v}
              defaultChecked={perms?.includes(v) ?? v === "orders"}
              className="size-4"
            />
            {l}
          </label>
        ))}
      </fieldset>
    </>
  );
}

export default async function AdminStaff() {
  const actor = await needAdmin();
  const { members, invites } = await listStaff(getDb(), actor);
  return (
    <>
      <PageHead title="თანამშრომლები" sub="დაამატე გუნდის წევრი და მიეცი საჭირო უფლებები" />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-3">
          {members.map((m) => {
            const me = m.id === actor.userId;
            return (
              <section key={m.id} className={`${card} grid gap-2`}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full bg-blush font-bold text-brand">
                    {m.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">
                      {m.name} {me && <span className="text-muted">(შენ)</span>}
                    </b>
                    <small className="block truncate text-muted">{m.email}</small>
                  </div>
                  <Pill tone={m.role === "admin" ? "brand" : "neutral"}>
                    {m.role === "admin" ? "ადმინისტრატორი" : "თანამშრომელი"}
                  </Pill>
                </div>
                {m.role === "staff" && (
                  <p className="text-sm text-muted">
                    უფლებები:{" "}
                    {m.permissions.map((p) => PERMS.find(([v]) => v === p)?.[1] ?? p).join(" · ")}
                  </p>
                )}
                {!me && (
                  <details>
                    <summary className="cursor-pointer text-sm font-bold text-brand">
                      შეცვლა ან წაშლა
                    </summary>
                    <div className="mt-3 grid gap-3">
                      <ActionForm
                        action={updateStaffAction.bind(null, m.id)}
                        submit="შენახვა"
                        className="grid gap-3"
                      >
                        <RoleFields role={m.role} perms={m.permissions} />
                      </ActionForm>
                      <form action={removeStaffAction.bind(null, m.id)}>
                        <RowButton tone="outline">გუნდიდან წაშლა</RowButton>
                      </form>
                    </div>
                  </details>
                )}
              </section>
            );
          })}
          {invites.length > 0 && (
            <>
              <h2 className="mt-3 font-bold">მოწვეულები (ჯერ არ დარეგისტრირებულან)</h2>
              {invites.map((i) => (
                <section
                  key={i.email}
                  className={`${card} flex flex-wrap items-center gap-3 border-dashed`}
                >
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{i.email}</b>
                    <small className="text-muted">
                      {i.role === "admin"
                        ? "ადმინისტრატორი"
                        : i.permissions
                            .map((p) => PERMS.find(([v]) => v === p)?.[1] ?? p)
                            .join(" · ")}
                    </small>
                  </div>
                  <form action={cancelInviteAction.bind(null, i.email)}>
                    <RowButton tone="outline">გაუქმება</RowButton>
                  </form>
                </section>
              ))}
            </>
          )}
        </div>

        <section className={`${card} content-start`}>
          <h2 className="mb-1 text-lg font-bold">+ თანამშრომლის დამატება</h2>
          <p className="mb-3 text-sm text-muted">
            თუ ამ ელფოსტით ანგარიში უკვე არსებობს, უფლებები მაშინვე მიენიჭება. თუ არა, ადამიანი
            საიტზე ამ ელფოსტით დარეგისტრირდება და შესვლისთანავე დაინახავს „ადმინ პანელის“ ღილაკს.
          </p>
          <ActionForm action={inviteStaffAction} submit="დამატება" className="grid gap-3">
            <label className={labelCls}>
              ელფოსტა
              <input
                name="email"
                type="email"
                required
                autoCapitalize="none"
                placeholder="name@example.ge"
                className={field}
              />
            </label>
            <RoleFields />
          </ActionForm>
        </section>
      </div>
    </>
  );
}
