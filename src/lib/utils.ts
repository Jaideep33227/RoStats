import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function compactNumber(n: number | bigint | null | undefined): string {
  if (n == null) return "—";
  const num = typeof n === "bigint" ? Number(n) : n;
  if (!isFinite(num)) return "—";
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

export function fullNumber(n: number | bigint | null | undefined): string {
  if (n == null) return "—";
  const num = typeof n === "bigint" ? Number(n) : n;
  return new Intl.NumberFormat("en").format(num);
}

export function usd(n: number | null | undefined): string {
  if (n == null || !isFinite(n)) return "—";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: n < 100 ? 2 : 0,
  }).format(n);
}

export function robux(n: number | null | undefined): string {
  if (n == null) return "—";
  return `R$ ${fullNumber(n)}`;
}

export function pct(n: number | null | undefined, digits = 1): string {
  if (n == null || !isFinite(n)) return "—";
  const s = n.toFixed(digits);
  return `${n > 0 ? "+" : ""}${s}%`;
}

export function likeRatio(up: number, down: number): number | null {
  const total = up + down;
  if (total === 0) return null;
  return (up / total) * 100;
}

export function timeAgo(date: Date | string | number | null | undefined): string {
  if (date == null) return "—";
  const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date;
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

/** Convert any object's BigInt fields to numbers for client components. */
export function plain<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(",")];
  for (const r of rows) lines.push(headers.map((h) => escape(r[h])).join(","));
  return lines.join("\n");
}
