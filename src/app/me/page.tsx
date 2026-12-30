import type { Metadata } from "next";

import { SettingsPage } from "@/components/settings/settings-page";

export const metadata: Metadata = {
  title: "我的 · My Progress",
  description: "JSON 数据备份与恢复、安装到手机桌面，以及当前基础资料。",
};

export default function MePage() {
  return <SettingsPage />;
}
