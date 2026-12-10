import { shiftDay } from "./buckets";

export type Quarter = { label: string; from: string; to: string };

const MONTHS_PER_QUARTER = 3;

function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}-01`;
}

export function quarterOf(day: string): Quarter {
  const year = Number(day.slice(0, 4));
  const index = Math.floor((Number(day.slice(5, 7)) - 1) / MONTHS_PER_QUARTER);
  const startMonth = index * MONTHS_PER_QUARTER + 1;
  const nextStart =
    index === 3 ? monthKey(year + 1, 1) : monthKey(year, startMonth + MONTHS_PER_QUARTER);
  return {
    label: `Q${index + 1} ${year}`,
    from: monthKey(year, startMonth),
    to: shiftDay(nextStart, -1),
  };
}

export function recentQuarters(today: string, count: number): Quarter[] {
  const quarters = [quarterOf(today)];
  while (quarters.length < count) {
    quarters.push(quarterOf(shiftDay(quarters[quarters.length - 1].from, -1)));
  }
  return quarters;
}
