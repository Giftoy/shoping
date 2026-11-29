import { listCategories } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { ActionForm, field, RowButton } from "@/components/forms";
import Link from "@/components/link";
import { card, PageHead } from "@/components/panel/shell";
import {
  addCategoryAction,
  moveCategoryAction,
  removeCategoryAction,
  renameCategoryAction,
} from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "კატეგორიები" };

export default async function AdminCategories() {
  await needAdmin("products");
  const categories = await listCategories(getDb());
  return (
    <>
      <PageHead title="კატეგორიები" sub="კატალოგში ამ თანმიმდევრობით ჩანს" />
      <div className="grid max-w-2xl gap-5">
        <ActionForm action={addCategoryAction} submit="დამატება" className="grid gap-2">
          <label className="grid gap-1 text-sm font-bold">
            ახალი კატეგორია
            <input
              name="name"
              required
              minLength={2}
              maxLength={40}
              placeholder="მაგ. კაბელი"
              className={field}
            />
          </label>
        </ActionForm>

        <ul className="grid gap-2">
          {categories.map((c, i) => (
            <li key={c.name} className={`${card} grid gap-2 p-3.5`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <b className="break-words">{c.name}</b>
                  <Link
                    href={`/catalog?category=${encodeURIComponent(c.name)}`}
                    className="ml-2 text-sm text-muted underline"
                  >
                    {c.products} ნივთი
                  </Link>
                </div>
                <div className="flex shrink-0 gap-1">
                  <form action={moveCategoryAction.bind(null, c.name, "up")}>
                    <button
                      type="submit"
                      disabled={i === 0}
                      aria-label={`${c.name}: ზემოთ`}
                      className="size-10 cursor-pointer rounded-full border border-line disabled:opacity-30"
                    >
                      ↑
                    </button>
                  </form>
                  <form action={moveCategoryAction.bind(null, c.name, "down")}>
                    <button
                      type="submit"
                      disabled={i === categories.length - 1}
                      aria-label={`${c.name}: ქვემოთ`}
                      className="size-10 cursor-pointer rounded-full border border-line disabled:opacity-30"
                    >
                      ↓
                    </button>
                  </form>
                </div>
              </div>
              <details>
                <summary className="cursor-pointer text-sm font-bold text-brand">
                  გადარქმევა ან წაშლა
                </summary>
                <div className="mt-2 grid gap-2">
                  <ActionForm
                    action={renameCategoryAction.bind(null, c.name)}
                    submit="სახელის შეცვლა"
                    className="grid gap-2"
                  >
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={40}
                      defaultValue={c.name}
                      aria-label="ახალი სახელი"
                      className={field}
                    />
                    <small className="text-muted">
                      ამ კატეგორიის ყველა ნივთი გადავა ახალ სახელზე.
                    </small>
                  </ActionForm>
                  {c.products === 0 && (
                    <form action={removeCategoryAction.bind(null, c.name)}>
                      <RowButton tone="outline">კატეგორიის წაშლა</RowButton>
                    </form>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
