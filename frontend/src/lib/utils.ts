import { type ClassValue, clsx } from 'clsx';
import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isValid,
  parseISO,
} from 'date-fns';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUsd(amount: number | string | undefined | null): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = parseISO(iso);
  if (!isValid(parsed)) return iso;
  return format(parsed, 'dd MMM yyyy');
}

export function formatDateTimeLabel(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = parseISO(iso);
  if (!isValid(parsed)) return iso;
  return format(parsed, 'dd MMM, HH:mm');
}

export function daysUntilDate(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const parsed = parseISO(iso);
  if (!isValid(parsed)) return null;
  return differenceInCalendarDays(parsed, new Date());
}

export function relativeTimeFromNow(iso: string | null | undefined): string {
  if (!iso) return '';
  const parsed = parseISO(iso);
  if (!isValid(parsed)) return '';
  return formatDistanceToNowStrict(parsed, { addSuffix: true });
}
