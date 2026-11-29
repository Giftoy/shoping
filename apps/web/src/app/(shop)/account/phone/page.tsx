import { formatGel } from "@kokrochina/core";
import type { Metadata } from "next";
import Link from "next/link";
import { DevicePicker } from "@/components/device-picker";
import { card, PageHead } from "@/components/panel/shell";
import { getMyDevice } from "@/lib/device";
import { listDeviceModels } from "@/lib/queries";

export const metadata: Metadata = { title: "ჩემი ტელეფონი" };

export default async function MyPhonePage() {
  const [device, models] = await Promise.all([getMyDevice(), listDeviceModels()]);
  return (
    <div className="max-w-lg">
      <PageHead title="ჩემი ტელეფონი" />
      <div className={`${card} grid gap-3`}>
        <p className="text-[15px] text-muted">
          მოდელის მიხედვით ყველა აქსესუარზე ვაჩვენებთ, ერგება თუ არა, და ვითვლით ჩაბარების ფასს.
        </p>
        <DevicePicker models={models} current={device?.slug} />
        {device && (
          <p className="text-[15px]">
            {device.name}-ის ჩაბარება (128 GB, კარგი მდგომარეობა):{" "}
            <b className="font-display">~{formatGel(device.estimate)}</b>
          </p>
        )}
        {device && (
          <Link href="/catalog?mine=1" className="font-bold text-brand">
            ნახე {device.name}-ის აქსესუარები →
          </Link>
        )}
      </div>
    </div>
  );
}
