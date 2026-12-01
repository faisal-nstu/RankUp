import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(val: number): string {
  if (isNaN(val) || !isFinite(val)) return '0.0%';
  return `${val.toFixed(1)}%`;
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
}

export function validateUsername(username: string): string | null {
  const cleaned = username.trim().toLowerCase();
  if (!cleaned) return 'Username is required.';
  if (cleaned.length < 3) return 'Username must be at least 3 characters.';
  if (cleaned.length > 30) return 'Username must be 30 characters or fewer.';
  if (!/^[a-z0-9._-]+$/.test(cleaned)) {
    return 'Username can only contain letters, numbers, dots, underscores, and hyphens.';
  }
  return null;
}

export function usernameToAuthEmail(username: string): string {
  const cleaned = username.trim().toLowerCase();
  return `${cleaned}@unoleague.local`;
}
