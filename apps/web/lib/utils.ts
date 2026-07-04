import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind class merging utility */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format currency with symbol */
export function formatCurrency(
  amount: string | number,
  currency: string,
  locale = "en-US",
): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency} ${num.toFixed(2)}`;
  }
}

/** Format date to readable string, optionally including the time */
export function formatDate(
  date: string | Date,
  format = "medium",
  withTime = false,
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: format as Intl.DateTimeFormatOptions["dateStyle"],
    ...(withTime ? { timeStyle: "short" as const } : {}),
  }).format(d);
}

/** Truncate string with ellipsis */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}

/** Generate initials from name */
export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

/** Mask sensitive data (e.g. account numbers) */
export function mask(value: string, visibleChars = 4): string {
  if (value.length <= visibleChars) return value;
  return "•".repeat(value.length - visibleChars) + value.slice(-visibleChars);
}
