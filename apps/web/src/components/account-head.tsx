import { IconChevronLeft } from "@/components/icons";
import Link from "@/components/link";

/** Title of an account section; on phones it also leads back to the account list. */
export function AccountHead({ title }: { title: string }) {
  return (
    <div className="mb-5 flex items-center gap-2">
      <Link
        href="/account"
        aria-label="ანგარიში"
        className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-card lg:hidden"
      >
        <IconChevronLeft />
      </Link>
      <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">{title}</h1>
    </div>
  );
}
