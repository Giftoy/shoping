import type { Metadata } from "next";
import { AccountHead } from "@/components/account-head";
import { DevicePicker } from "@/components/device-picker";
import Link from "@/components/link";
import { card } from "@/components/panel/shell";
import { getMyDevice } from "@/lib/device";
import { listDeviceModels } from "@/lib/queries";

export const metadata: Metadata = { title: "ჩემი ტელეფონი" };

export default async function MyPhonePage() {
  const [device, models] = await Promise.all([getMyDevice(), listDeviceModels()]);
  return (
    <div className="max-w-lg">
      <AccountHead title="ჩემი ტელეფონი" />
      <div className={`${card} grid gap-3`}>
        <p className="text-[15px] text-muted">
          მოდელის მიხედვით ყველა აქსესუარზე ვაჩვენებთ, ერგება თუ არა.
        </p>
        <DevicePicker models={models} current={device?.slug} />
        {device && (
          <Link href="/catalog?mine=1" className="font-bold text-brand">
            ნახე {device.name}-ის აქსესუარები →
          </Link>
        )}
      </div>
    </div>
  );
}
