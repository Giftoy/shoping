import Link from "@/components/link";

export default function NotFound() {
  return (
    <div className="wrap py-20 text-center">
      <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
        ეს ნივთი ვერ მოიძებნა
      </h1>
      <Link href="/catalog" className="mt-4 inline-block font-bold text-brand">
        დაბრუნდი კატალოგში →
      </Link>
    </div>
  );
}
