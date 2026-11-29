import { IconInfo } from "@/components/icons";

/** Four steps that explain the product workflow to a new shop owner. */
export function ProductHelp() {
  const steps = [
    "გადადი მენიუში „პროდუქტები“.",
    "დააჭირე „+ პროდუქტის დამატება“: ატვირთე ფოტოები, მიუთითე სახელი, ბრენდი, კატეგორია, ფასი და მარაგი.",
    "არსებულის შესაცვლელად დააჭირე ✎-ს: ფასი, მარაგი ან ჩართვა/გამორთვა იქვე იცვლება.",
    "ცვლილების შემდეგ დააჭირე „შენახვა“. საიტზე მაშინვე გამოჩნდება.",
  ];
  return (
    <section className="rounded-[20px] border border-line bg-gradient-to-br from-blush/60 to-transparent p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold text-brand">
        <IconInfo /> როგორ დავამატოთ ან შევცვალოთ პროდუქტი?
      </h2>
      <ol className="mt-3 grid gap-2.5">
        {steps.map((s, i) => (
          <li key={s} className="flex gap-3 rounded-xl bg-bg p-3 text-[15px]">
            <b className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm text-white">
              {i + 1}
            </b>
            {s}
          </li>
        ))}
      </ol>
    </section>
  );
}
