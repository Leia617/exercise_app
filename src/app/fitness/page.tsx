import type { Metadata } from "next";

import { FitnessPage } from "@/components/fitness/fitness-page";

export const metadata: Metadata = {
  title: "健身与增肌 · My Progress",
  description: "12 周训练日历、动作教学、每日饮食记录与每周体重趋势。",
};

export default function FitnessRoutePage() {
  return <FitnessPage />;
}
