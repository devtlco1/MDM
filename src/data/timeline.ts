/**
 * Operational timeline: meters installed ~2.5 months ago; reads, billing & reports ~2 months.
 */

import { dataAnchorNow, dataAnchorMs } from './anchor';

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const METER_INSTALL_DAYS_AGO = 76;
export const OPERATIONAL_HISTORY_DAYS = 62;

/** Demo "now" — stable for SSR/hydration (see data/anchor.ts) */
export function systemNow(): Date {
  return dataAnchorNow();
}

export function meterInstallTimestamp(seed = 0): number {
  const base = dataAnchorMs() - METER_INSTALL_DAYS_AGO * 86400000;
  const spread = ((seed * 7919) % 14) * 86400000;
  return base + spread;
}

export function meterInstallDate(seed = 0): string {
  return new Date(meterInstallTimestamp(seed)).toISOString().split('T')[0];
}

/** Deterministic moment within operational history window */
export function randomInHistoryWindow(seed: number): string {
  const end = dataAnchorMs();
  const start = end - OPERATIONAL_HISTORY_DAYS * 86400000;
  const t = start + (Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) * (end - start);
  return new Date(t).toISOString();
}

export function formatCycleLabel(d: Date): string {
  return `${MONTHS_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Billing / report cycles for the last 2 months + current month */
export function getBillingCycles(): string[] {
  const now = systemNow();
  const cycles: string[] = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    cycles.push(formatCycleLabel(d));
  }
  return cycles;
}

export function getCurrentBillingCycle(): string {
  return formatCycleLabel(systemNow());
}

export function getPreviousBillingCycle(): string {
  const d = systemNow();
  return formatCycleLabel(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)));
}

export function getReportDateRange(): { from: string; to: string } {
  const to = systemNow();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - OPERATIONAL_HISTORY_DAYS);
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  };
}

export function getReportPeriodLabel(): string {
  const { from, to } = getReportDateRange();
  return `${from} → ${to}`;
}

export function daysSinceInstall(): number {
  return METER_INSTALL_DAYS_AGO;
}

/** Chart labels: weekly points over operational history */
export function getWeeklyTrendLabels(count = 8): string[] {
  const labels: string[] = [];
  const now = systemNow();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i * 7);
    labels.push(`${MONTHS_EN[d.getUTCMonth()]} ${d.getUTCDate()}`);
  }
  return labels;
}

export function getMonthlyTrendLabels(count = 3): { month: string; year: number }[] {
  const now = systemNow();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (count - 1 - i), 1));
    return { month: MONTHS_EN[d.getUTCMonth()], year: d.getUTCFullYear() };
  });
}
