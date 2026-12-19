import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { addDays, format, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ETA range: scheduled delivery date through delivery date + 3 days, e.g. "Oct 12 – 15" or "Oct 29 – Nov 1"
export function formatEtaRange(dateStr: string, extraDays = 3): string {
  try {
    const start = parseISO(dateStr);
    const end = addDays(start, extraDays);
    const sameMonth = start.getMonth() === end.getMonth();
    return `${format(start, "MMM d")} – ${format(end, sameMonth ? "d" : "MMM d")}`;
  } catch {
    return dateStr;
  }
}
