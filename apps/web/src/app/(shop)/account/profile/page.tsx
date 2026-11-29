import { eq, getDb, schema } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, labelCls } from "@/components/forms";
import { PageHead } from "@/components/panel/shell";
import { SignOutButton } from "@/components/sign-out";
import { ROLE } from "@/lib/labels";
import { updateProfileAction } from "@/server/account-actions";
import { needUser } from "@/server/guards";

export const metadata: Metadata = { title: "პროფილი" };

export default async function ProfilePage() {
  const actor = await needUser("/account/profile");
  const me = await getDb().query.user.findFirst({ where: eq(schema.user.id, actor.userId) });
  if (!me) return null;
  return (
    <div className="max-w-md">
      <PageHead title="პროფილი" sub={`${me.email} · ${ROLE[me.role]}`} />
      <ActionForm action={updateProfileAction} submit="შენახვა">
        <label className={labelCls}>
          სახელი და გვარი
          <input name="name" defaultValue={me.name} required minLength={2} className={field} />
        </label>
        <label className={labelCls}>
          ტელეფონი
          <input
            name="phone"
            defaultValue={me.phone ?? ""}
            inputMode="tel"
            placeholder="5XX XX XX XX"
            className={field}
          />
        </label>
      </ActionForm>
      <div className="mt-8 border-t border-line pt-4">
        <SignOutButton />
      </div>
    </div>
  );
}
