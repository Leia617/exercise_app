const WEEKDAYS = [
  "星期日",
  "星期一",
  "星期二",
  "星期三",
  "星期四",
  "星期五",
  "星期六",
] as const;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Returns a local-time YYYY-MM-DD key. Never use toISOString() for calendar days. */
export function getDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon local time avoids DST and timezone edge cases around midnight. */
export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
}

export function addDaysToKey(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  return getDateKey(date);
}

export function getWeekdayIndex(dateKey: string): number {
  return parseDateKey(dateKey).getDay();
}

export function formatHeaderDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1}月${date.getDate()}日 · ${WEEKDAYS[date.getDay()]}`;
}

export function formatShortDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatLongDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`;
}

export function formatWeekday(dateKey: string): string {
  return WEEKDAYS[parseDateKey(dateKey).getDay()];
}

export interface Greeting {
  title: string;
  subtitle: string;
  period: "morning" | "noon" | "afternoon" | "evening" | "late";
}

export function getGreeting(date: Date = new Date()): Greeting {
  const hour = date.getHours();

  if (hour >= 5 && hour < 11) {
    return {
      title: "早上好",
      subtitle: "不赶时间，慢慢开始今天。",
      period: "morning",
    };
  }
  if (hour >= 11 && hour < 13) {
    return {
      title: "中午好",
      subtitle: "先好好吃饭，再慢慢推进。",
      period: "noon",
    };
  }
  if (hour >= 13 && hour < 18) {
    return {
      title: "下午好",
      subtitle: "专注眼前这一件，就已经很好。",
      period: "afternoon",
    };
  }
  if (hour >= 18 && hour < 23) {
    return {
      title: "晚上好",
      subtitle: "今天辛苦了，剩下的时间留给自己。",
      period: "evening",
    };
  }
  return {
    title: "夜深了",
    subtitle: "做完这一件，就准备好好休息。",
    period: "late",
  };
}

export function formatMinutesLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0 分钟";
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} 小时` : `${hours} 小时 ${rest} 分钟`;
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  return timeToMinutes(endTime) - timeToMinutes(startTime);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

/**
 * The personal day is anchored at 05:00 so late-night times (00:30) sort
 * after evening blocks rather than at the top of the schedule.
 */
export const DAY_ANCHOR_MINUTES = 5 * 60;

export function toAnchoredMinutes(time: string): number {
  const raw = timeToMinutes(time);
  return raw < DAY_ANCHOR_MINUTES ? raw + 24 * 60 : raw;
}

export function toAnchoredNowMinutes(date: Date = new Date()): number {
  return toAnchoredMinutes(
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  );
}

/** Formats an integer count of minutes as "50 分钟" for durations. */
export function durationBetween(startTime: string, endTime: string): string {
  return formatMinutesLabel(getDurationMinutes(startTime, endTime));
}
