"use client";
import { chipClass } from "@kokrochina/ui";
import { useState } from "react";
import { IconClose } from "@/components/icons";
import { createProductAction } from "@/server/admin-actions";
import { ActionForm, field, labelCls } from "./forms";
import { appendPhotos, PhotoPicker, type PickedPhoto } from "./photo-picker";

type Model = { slug: string; name: string };

const ACCESSORY_ART = [
  ["case", "ქეისი"],
  ["glass", "დამცავი მინა"],
  ["charger", "დამტენი"],
  ["buds", "ყურსასმენი"],
  ["watch", "საათი"],
  ["power", "პაუერბანკი"],
] as const;

const NEW = "__new";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 rounded-[20px] border border-line p-4 sm:p-5">
      <h2 className="flex items-center gap-2.5 font-bold">
        <b className="grid size-7 place-items-center rounded-full bg-brand text-sm text-white">
          {n}
        </b>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ProductForm({
  models,
  categories,
  brands,
}: {
  models: Model[];
  categories: string[];
  brands: string[];
}) {
  const [kind, setKind] = useState<"phone" | "accessory">("accessory");
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [category, setCategory] = useState(categories[0] ?? NEW);
  const [condition, setCondition] = useState<"new" | "used">("new");
  const [universal, setUniversal] = useState(false);
  const [variants, setVariants] = useState([{ key: 0 }]);
  const isPhone = kind === "phone";

  return (
    <ActionForm
      action={createProductAction}
      submit="პროდუქტის დამატება"
      className="grid max-w-3xl gap-4"
      prepare={(form) => appendPhotos(form, photos)}
    >
      <input type="hidden" name="kind" value={kind} />

      <Step n={1} title="ძირითადი ინფორმაცია">
        <div className="grid grid-cols-2 gap-2">
          {(["accessory", "phone"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => {
                setKind(k);
                setVariants(k === "phone" ? [{ key: 0 }, { key: 1 }, { key: 2 }] : [{ key: 0 }]);
              }}
              className={chipClass(kind === k, "min-h-11 justify-center text-[15px]")}
            >
              {k === "phone" ? "ტელეფონი" : "აქსესუარი"}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>
            სახელი
            <input
              name="name"
              required
              minLength={2}
              placeholder={isPhone ? "iPhone 17 Pro" : "სილიკონის ქეისი iPhone 16"}
              className={field}
            />
          </label>
          <label className={labelCls}>
            ბრენდი
            <input
              name="brand"
              list="brands"
              maxLength={40}
              placeholder="Apple, Samsung…"
              className={field}
            />
            <datalist id="brands">
              {brands.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </label>
          {isPhone ? (
            <label className={labelCls}>
              მოდელი
              <select name="deviceModel" required className={field}>
                {models.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-2">
              <label className={labelCls}>
                კატეგორია
                <select
                  name={category === NEW ? undefined : "category"}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={field}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value={NEW}>+ ახალი კატეგორია…</option>
                </select>
              </label>
              {category === NEW && (
                <input
                  name="category"
                  required
                  minLength={2}
                  maxLength={40}
                  placeholder="ახალი კატეგორიის სახელი"
                  aria-label="ახალი კატეგორიის სახელი"
                  className={field}
                />
              )}
            </div>
          )}
        </div>

        <label className={labelCls}>
          აღწერა
          <textarea
            name="description"
            rows={4}
            maxLength={5000}
            placeholder="მასალა, თავსებადობა, რა მოყვება კომპლექტში…"
            className={field}
          />
        </label>

        {isPhone && (
          <fieldset className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2">
            <legend className="px-1 text-sm font-bold">სპეციფიკაციები</legend>
            <label className={labelCls}>
              ეკრანი
              <input name="screen" required placeholder="6.7″ OLED 120 Hz" className={field} />
            </label>
            <label className={labelCls}>
              ეკრანი, ინჩი
              <input name="screenIn" type="number" step="0.1" required className={field} />
            </label>
            <label className={labelCls}>
              კამერა
              <input name="camera" required placeholder="50 MP × 3" className={field} />
            </label>
            <label className={labelCls}>
              მთავარი კამერა, MP
              <input name="cameraMp" type="number" required className={field} />
            </label>
            <label className={labelCls}>
              ბატარეა, mAh
              <input name="batteryMah" type="number" required className={field} />
            </label>
            <label className={labelCls}>
              მდგომარეობა
              <select
                name="condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as "new" | "used")}
                className={field}
              >
                <option value="new">ახალი</option>
                <option value="used">მეორადი (შემოწმებული)</option>
              </select>
            </label>
            {condition === "used" && (
              <label className={labelCls}>
                ბატარეის მდგომარეობა, %
                <input
                  name="batteryHealth"
                  type="number"
                  min={1}
                  max={100}
                  required
                  className={field}
                />
              </label>
            )}
          </fieldset>
        )}

        {!isPhone && (
          <fieldset className="grid gap-2 rounded-2xl border border-line p-4">
            <legend className="px-1 text-sm font-bold">რომელ ტელეფონებს ერგება</legend>
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                name="fits"
                value="*"
                checked={universal}
                onChange={(e) => setUniversal(e.target.checked)}
                className="size-4"
              />
              უნივერსალური (USB-C, Bluetooth)
            </label>
            {!universal && (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {models.map((m) => (
                  <label key={m.slug} className="flex items-center gap-2 text-[15px]">
                    <input type="checkbox" name="fits" value={m.slug} className="size-4" />
                    {m.name}
                  </label>
                ))}
              </div>
            )}
            <small className="text-muted">
              ზუსტი მონიშვნა ამცირებს დაბრუნებებს: არათავსებადი მოდელის მფლობელებს ეს ნივთი „არ
              ერგება“ ნიშნით ჩანს.
            </small>
          </fieldset>
        )}
      </Step>

      <Step n={2} title="ფოტოები">
        <PhotoPicker photos={photos} onChange={setPhotos} />
      </Step>

      <Step n={3} title="ფასი და მარაგი">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            ფასი, ₾
            <input
              name="price"
              type="number"
              inputMode="decimal"
              required
              min={1}
              step="0.01"
              className={field}
            />
          </label>
          <label className={labelCls}>
            ძველი ფასი, ₾ (ფასდაკლებისთვის)
            <input
              name="compareAtPrice"
              type="number"
              inputMode="decimal"
              min={1}
              step="0.01"
              className={field}
            />
          </label>
        </div>
        <fieldset className="grid gap-2 rounded-2xl border border-line p-4">
          <legend className="px-1 text-sm font-bold">
            {isPhone ? "მეხსიერების ვარიანტები" : "მარაგი"}
          </legend>
          {variants.map((v, i) => (
            <div
              key={v.key}
              className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-2"
            >
              <label className="grid gap-1 text-xs text-muted">
                სახელი
                <input
                  name="variantLabel"
                  required
                  defaultValue={isPhone ? (["128 GB", "256 GB", "512 GB"][i] ?? "") : "სტანდარტი"}
                  className="rounded-lg border border-line bg-bg px-2 py-2 text-sm text-ink"
                />
              </label>
              <label className="grid gap-1 text-xs text-muted">
                ფასის სხვაობა, ₾
                <input
                  name="variantDelta"
                  type="number"
                  step="0.01"
                  defaultValue={0}
                  className="rounded-lg border border-line bg-bg px-2 py-2 text-sm text-ink"
                />
              </label>
              <label className="grid gap-1 text-xs text-muted">
                რაოდენობა
                <input
                  name="variantStock"
                  type="number"
                  min={0}
                  required
                  defaultValue={1}
                  className="rounded-lg border border-line bg-bg px-2 py-2 text-sm text-ink"
                />
              </label>
              <button
                type="button"
                aria-label="ვარიანტის წაშლა"
                disabled={variants.length === 1}
                onClick={() => setVariants((vs) => vs.filter((x) => x.key !== v.key))}
                className="size-9 cursor-pointer rounded-full border border-line disabled:opacity-30"
              >
                <IconClose />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setVariants((vs) => [...vs, { key: Math.max(...vs.map((x) => x.key)) + 1 }])
            }
            className="w-fit cursor-pointer text-sm font-bold text-brand"
          >
            + ვარიანტის დამატება
          </button>
        </fieldset>
      </Step>

      <Step n={4} title="დამატება">
        <details className="rounded-2xl border border-line p-4">
          <summary className="cursor-pointer font-bold">დამატებითი პარამეტრები</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              გარანტია, თვე
              <input
                name="warrantyMonths"
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                defaultValue={isPhone ? 24 : 12}
                key={`w-${kind}`}
                className={field}
              />
            </label>
            <label className={labelCls}>
              მისამართი (ლათინურად, არასავალდებულო)
              <input
                name="slug"
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                placeholder="თავისით შეიქმნება სახელიდან"
                autoCapitalize="none"
                className={field}
              />
            </label>
            <label className={labelCls}>
              ხატულა (როცა ფოტო არ არის)
              <select
                name="art"
                className={field}
                defaultValue={isPhone ? "phone" : "case"}
                key={kind}
              >
                {isPhone ? (
                  <>
                    <option value="phone">ტელეფონი</option>
                    <option value="fold">დასაკეცი</option>
                  </>
                ) : (
                  ACCESSORY_ART.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))
                )}
              </select>
            </label>
            <label className={labelCls}>
              ფერი
              <input
                name="color"
                type="color"
                defaultValue="#1d2b4a"
                className="h-12 w-full rounded-xl border border-line bg-bg px-1"
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Google-ის სათაური (SEO, არასავალდებულო)
              <input
                name="seoTitle"
                maxLength={70}
                placeholder="თავისით აიღებს პროდუქტის სახელს"
                className={field}
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Google-ის აღწერა (SEO, არასავალდებულო)
              <textarea
                name="seoDescription"
                maxLength={170}
                rows={2}
                placeholder="1-2 წინადადება, რასაც ძიებაში დაინახავენ"
                className={field}
              />
            </label>
          </div>
        </details>
      </Step>

      <label className="flex items-center gap-2 text-[15px]">
        <input type="checkbox" name="published" defaultChecked className="size-4" /> მაშინვე
        გამოქვეყნება
      </label>
    </ActionForm>
  );
}
