import type { Metadata } from "next";

import { StudyPage } from "@/components/study/study-page";

export const metadata: Metadata = {
  title: "教资备考 · My Progress",
  description: "12 周教资备考计划、章节进度、真题记录与错题本。",
};

export default function StudyRoutePage() {
  return <StudyPage />;
}
