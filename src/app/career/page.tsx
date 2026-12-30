import type { Metadata } from "next";

import { CareerPage } from "@/components/career/career-page";

export const metadata: Metadata = {
  title: "求职管理 · My Progress",
  description: "岗位库、投递看板、筛选统计与简历版本管理。",
};

export default function CareerRoutePage() {
  return <CareerPage />;
}
