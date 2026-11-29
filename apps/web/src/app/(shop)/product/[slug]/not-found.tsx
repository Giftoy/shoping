import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-20 text-center">
      <h1 className="text-3xl font-extrabold">ეს ნივთი ვერ მოიძებნა</h1>
      <Link href="/catalog" className="mt-4 inline-block font-bold text-brand">
        დაბრუნდი კატალოგში →
      </Link>
    </div>
  );
}
