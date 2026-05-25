import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);
}

export function formatIQD(n: number): string {
  if (n >= 1_000_000_000) return `IQD ${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `IQD ${(n / 1_000_000).toFixed(1)}M`;
  return `IQD ${formatNumber(n)}`;
}

export function formatMWh(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)} GWh`;
  return `${formatNumber(n, 1)} MWh`;
}

export function formatPercent(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

import { dataAnchorNow } from '@/data/anchor';

export function relativeTime(dateStr: string, now: Date = dataAnchorNow()): string {
  const date = new Date(dateStr);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (Number.isNaN(diff)) return '—';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function randomBetween(min: number, max: number, decimals = 0): number {
  const val = Math.random() * (max - min) + min;
  return decimals === 0 ? Math.floor(val) : parseFloat(val.toFixed(decimals));
}

export function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

export function generateMeterNo(index: number): string {
  return `2026${String(55483637 + (index - 1) * 17391).padStart(8, '0')}`;
}

export function generateAccountNo(index: number): string {
  return `IQ-AC-${String(index).padStart(8, '0')}`;
}

export function generateOrderNo(prefix: string, index: number): string {
  return `${prefix}-2026-${String(index).padStart(5, '0')}`;
}

export function generateCampaignNo(): string {
  const now = dataAnchorNow();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `RC-${date}-${seq}`;
}

export function hoursAgo(h: number): string {
  const d = dataAnchorNow();
  d.setTime(d.getTime() - h * 3600000);
  return d.toISOString();
}

export function daysAgo(days: number): string {
  const d = dataAnchorNow();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString();
}

export function addMinutes(dateStr: string, mins: number): string {
  const d = new Date(dateStr);
  d.setMinutes(d.getMinutes() + mins);
  return d.toISOString();
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** UTC formatting — same output on server and client (avoids hydration mismatch) */
export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTHS_SHORT[d.getUTCMonth()];
  const year = d.getUTCFullYear();
  const hour = String(d.getUTCHours()).padStart(2, '0');
  const minute = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hour}:${minute}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = MONTHS_SHORT[d.getUTCMonth()];
  return `${day} ${month} ${d.getUTCFullYear()}`;
}

export function severityColor(s: string): string {
  switch (s) {
    case 'Critical': return 'text-red-400 bg-red-400/10 border-red-400/20';
    case 'High': return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
    case 'Medium': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    case 'Low': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
    default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
  }
}

export function statusColor(s: string): string {
  switch (s) {
    case 'Online': case 'Connected': case 'Success': case 'Active': case 'Verified': case 'Ready': case 'Completed':
      return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
    case 'Offline': case 'Disconnected': case 'Failed': case 'Rejected':
      return 'text-red-400 bg-red-400/10 border-red-400/20';
    case 'Intermittent': case 'Degraded': case 'Estimated': case 'Suspected': case 'Partial':
      return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    case 'Pending': case 'Queued': case 'In Progress': case 'Syncing': case 'Under Review':
      return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
    case 'Maintenance': case 'Unknown': case 'Missing':
      return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    case 'Confirmed': case 'Escalated': case 'Critical':
      return 'text-red-400 bg-red-400/10 border-red-400/20';
    case 'Exported': case 'Reconciled': case 'Approved':
      return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
    default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
  }
}

export function riskColor(r: string): string {
  switch (r) {
    case 'Critical': return 'text-red-400';
    case 'High': return 'text-orange-400';
    case 'Medium': return 'text-amber-400';
    case 'Low': return 'text-emerald-400';
    default: return 'text-slate-400';
  }
}

const IRAQI_FIRST_NAMES = ['Ahmed', 'Mohammed', 'Ali', 'Hassan', 'Hussein', 'Omar', 'Khalid', 'Saad', 'Mustafa', 'Ibrahim', 'Fatima', 'Zahra', 'Sara', 'Nour', 'Rana', 'Huda', 'Lina', 'Maryam', 'Sana', 'Rasha'];
const IRAQI_LAST_NAMES = ['Al-Saadi', 'Al-Jubouri', 'Al-Tamimi', 'Al-Dulaimi', 'Al-Hamdani', 'Al-Rubaye', 'Al-Bayati', 'Al-Mosawi', 'Al-Kaabi', 'Al-Shammari', 'Al-Rashidi', 'Al-Ansari', 'Al-Azzawi', 'Al-Khafaji', 'Al-Obaidi', 'Al-Baghdadi', 'Al-Basri', 'Al-Najafi', 'Al-Karbalai', 'Al-Moussawi'];

export function randomIraqiName(seed: number): string {
  const first = IRAQI_FIRST_NAMES[Math.floor(seededRandom(seed) * IRAQI_FIRST_NAMES.length)];
  const last = IRAQI_LAST_NAMES[Math.floor(seededRandom(seed + 100) * IRAQI_LAST_NAMES.length)];
  return `${first} ${last}`;
}
