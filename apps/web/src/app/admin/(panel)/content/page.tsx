import type { Metadata } from "next";
import { ActionForm, field, labelCls, RowButton } from "@/components/forms";
import { ImageUpload } from "@/components/image-upload";
import { card, PageHead } from "@/components/panel/shell";
import { getSite } from "@/lib/site";
import {
  clearSiteImageAction,
  updateSiteAction,
  uploadSiteImageAction,
} from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "საიტის კონტენტი და SEO" };

const hint = "text-xs font-normal text-muted";

function SiteImage({
  slot,
  id,
  title,
  text,
}: {
  slot: "heroImageId" | "ogImageId";
  id: string | null;
  title: string;
  text: string;
}) {
  return (
    <div className="grid gap-2">
      <b className="text-sm">{title}</b>
      <p className="text-sm text-muted">{text}</p>
      <div className="grid max-w-xs grid-cols-2 gap-2">
        {id && (
          <div className="grid gap-1">
            <div className="aspect-square overflow-hidden rounded-xl bg-card">
              {/* biome-ignore lint/performance/noImgElement: served pre-sized from /media */}
              <img src={`/media/${id}`} alt="" className="h-full w-full object-cover" />
            </div>
            <form action={clearSiteImageAction.bind(null, slot)}>
              <RowButton tone="outline">წაშლა</RowButton>
            </form>
          </div>
        )}
        <ImageUpload
          action={uploadSiteImageAction.bind(null, slot)}
          multiple={false}
          label={id ? "შეცვლა" : "+ ატვირთვა"}
        />
      </div>
    </div>
  );
}

export default async function SiteContentPage() {
  await needAdmin();
  const site = await getSite();
  const promises = [...site.promises, ...Array(Math.max(0, 4 - site.promises.length)).fill(null)];

  return (
    <>
      <PageHead title="პარამეტრები" sub="საიტის ფერი, მთავარი გვერდი, კონტაქტი, Google" />

      <section className={`${card} mb-4 grid gap-5 sm:grid-cols-2`}>
        <SiteImage
          slot="heroImageId"
          id={site.heroImageId}
          title="ჰეროს სურათი"
          text="მთავარი გვერდის ზედა ბანერი. ცარიელის შემთხვევაში ჩანს პროდუქტები."
        />
        <SiteImage
          slot="ogImageId"
          id={site.ogImageId}
          title="გაზიარების სურათი"
          text="ჩანს Facebook-ზე, Messenger-სა და Viber-ში ბმულის გაზიარებისას (1200×630 იდეალურია)."
        />
      </section>

      <ActionForm action={updateSiteAction} submit="შენახვა">
        <input type="hidden" name="heroImageId" value={site.heroImageId ?? ""} />
        <input type="hidden" name="ogImageId" value={site.ogImageId ?? ""} />

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">საიტის ფერი</h2>
          <p className="text-sm text-muted">
            მთავარი ფერი ღილაკებზე, ბანერებზე და ადმინის მენიუში.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {[
              ["#6a45f0", "იისფერი"],
              ["#c4122f", "ბროწეულისფერი"],
              ["#2563eb", "ლურჯი"],
              ["#0f9f6e", "მწვანე"],
              ["#e8590c", "ნარინჯისფერი"],
              ["#1f2937", "შავი"],
            ].map(([c, l]) => (
              <label key={c} className="cursor-pointer" title={l}>
                <input
                  type="radio"
                  name="brandColor"
                  value={c}
                  defaultChecked={site.brandColor === c}
                  className="peer sr-only"
                />
                <span className="flex items-center gap-2 rounded-full border border-line px-3 py-2 text-sm font-bold peer-checked:border-ink peer-checked:ring-2 peer-checked:ring-ink/20">
                  <i className="size-5 rounded-full" style={{ background: c }} />
                  {l}
                </span>
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="radio"
                name="brandColor"
                value="custom"
                className="size-4"
                defaultChecked={
                  !["#6a45f0", "#c4122f", "#2563eb", "#0f9f6e", "#e8590c", "#1f2937"].includes(
                    site.brandColor,
                  )
                }
              />
              სხვა:
              <input
                type="color"
                name="brandColorCustom"
                defaultValue={site.brandColor}
                className="h-9 w-12 rounded-lg border border-line"
              />
            </label>
          </div>
        </section>

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">ჰერო (მთავარი გვერდის ზედა ნაწილი)</h2>
          <label className={labelCls}>
            სათაური
            <input
              name="heroTitle"
              required
              maxLength={120}
              defaultValue={site.heroTitle}
              className={field}
            />
          </label>
          <label className={labelCls}>
            ტექსტი
            <textarea
              name="heroText"
              rows={3}
              maxLength={400}
              defaultValue={site.heroText}
              className={field}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              ღილაკის ტექსტი
              <input name="heroCta" maxLength={40} defaultValue={site.heroCta} className={field} />
            </label>
            <label className={labelCls}>
              ღილაკის ბმული <span className={hint}>მაგ. /catalog?category=ქეისი</span>
              <input
                name="heroCtaHref"
                maxLength={200}
                defaultValue={site.heroCtaHref}
                className={field}
              />
            </label>
          </div>
        </section>

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">„რატომ ჩვენ“ ბლოკი</h2>
          {promises.map((p, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr]">
              <input
                name="promiseTitle"
                maxLength={60}
                defaultValue={p?.title ?? ""}
                placeholder="სათაური"
                aria-label={`უპირატესობა ${i + 1}, სათაური`}
                className={field}
              />
              <input
                name="promiseText"
                maxLength={200}
                defaultValue={p?.text ?? ""}
                placeholder="მოკლე ტექსტი"
                aria-label={`უპირატესობა ${i + 1}, ტექსტი`}
                className={field}
              />
            </div>
          ))}
          <p className={hint}>ცარიელი სათაურით ხაზი არ გამოჩნდება.</p>
        </section>

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">მაღაზია და კონტაქტი</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={labelCls}>
              სახელი
              <input
                name="storeName"
                required
                maxLength={60}
                defaultValue={site.storeName}
                className={field}
              />
            </label>
            <label className={labelCls}>
              ტელეფონი
              <input
                name="phone"
                type="tel"
                maxLength={40}
                defaultValue={site.phone}
                className={field}
              />
            </label>
            <label className={labelCls}>
              მისამართი
              <input name="address" maxLength={160} defaultValue={site.address} className={field} />
            </label>
          </div>
        </section>

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">SEO: მთავარი გვერდი</h2>
          <label className={labelCls}>
            სათაური Google-ში <span className={hint}>მაქს. 70 სიმბოლო</span>
            <input
              name="seoTitle"
              required
              maxLength={70}
              defaultValue={site.seoTitle}
              className={field}
            />
          </label>
          <label className={labelCls}>
            აღწერა Google-ში <span className={hint}>მაქს. 170 სიმბოლო</span>
            <textarea
              name="seoDescription"
              rows={3}
              maxLength={170}
              defaultValue={site.seoDescription}
              className={field}
            />
          </label>
          <p className={hint}>
            Sitemap ავტომატურად ახლდება: /sitemap.xml. პროდუქტების SEO თითოეული პროდუქტის გვერდზეა.
          </p>
        </section>
      </ActionForm>
    </>
  );
}
