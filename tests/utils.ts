import type { Page } from "@playwright/test";

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function addDaysToKey(dateKey: string, amount: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

export function formatExamDateLong(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}

export function sheet(page: Page) {
  return page.locator('[data-slot="sheet-content"]');
}

export function alertDialog(page: Page) {
  return page.getByRole("alertdialog");
}

export function toast(page: Page, text: string) {
  return page.locator("[data-sonner-toast]").filter({ hasText: text });
}
