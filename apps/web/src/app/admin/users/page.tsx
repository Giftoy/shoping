import { adminListUsers } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { RowButton } from "@/components/forms";
import { ListFilter, str } from "@/components/panel/search";
import { Empty, PageHead, Pill, td, th } from "@/components/panel/shell";
import { date, ROLE } from "@/lib/labels";
import { setUserBannedAction, setUserRoleAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "მომხმარებლები" };

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  const actor = await needAdmin();
  const sp = await searchParams;
  const users = await adminListUsers(getDb(), actor, { q: str(sp.q), status: str(sp.status) });
  return (
    <>
      <PageHead title="მომხმარებლები" />
      <ListFilter
        action="/admin/users"
        q={str(sp.q)}
        status={str(sp.status)}
        statuses={[
          ["", "ყველა როლი"],
          ["customer", "მყიდველი"],
          ["seller", "გამყიდველი"],
          ["admin", "ადმინი"],
        ]}
      />
      {users.length === 0 ? (
        <Empty>ვერაფერი მოიძებნა.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>მომხმარებელი</th>
                <th className={th}>რეგისტრაცია</th>
                <th className={th}>შეკვეთები</th>
                <th className={th}>როლი</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className={td}>
                    <b>{u.name}</b> {u.banned && <Pill tone="red">დაბლოკილი</Pill>}
                    <br />
                    <span className="text-muted">
                      {u.email}
                      {u.phone && ` · ${u.phone}`}
                    </span>
                  </td>
                  <td className={td}>{date(u.createdAt)}</td>
                  <td className={td}>{u.orders}</td>
                  <td className={td}>
                    <form action={setUserRoleAction.bind(null, u.id)} className="flex gap-1.5">
                      <select
                        name="role"
                        defaultValue={u.role}
                        disabled={u.id === actor.userId}
                        className="rounded-lg border border-line bg-bg px-2 py-1.5"
                      >
                        {Object.entries(ROLE).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                      {u.id !== actor.userId && <RowButton tone="outline">შენახვა</RowButton>}
                    </form>
                  </td>
                  <td className={td}>
                    {u.id !== actor.userId && (
                      <form action={setUserBannedAction.bind(null, u.id, !u.banned)}>
                        <RowButton tone={u.banned ? "ink" : "outline"}>
                          {u.banned ? "განბლოკვა" : "დაბლოკვა"}
                        </RowButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
