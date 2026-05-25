/**
 * Billing logic — derived from live smart meter reads (aligned with dashboard KPIs).
 */

import { METER_POOL } from '@/data/meters';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { dataAnchorNow, dataAnchorMs } from '@/data/anchor';
import { getBillingCycles, getCurrentBillingCycle } from '@/data/timeline';
import { seededRandom } from '@/lib/utils';
import type { BillingBatch, BillingLineItem, SmartMeter } from '@/types';

export type BillingScopeType = 'National' | 'Company' | 'Governorate' | 'Feeder' | 'Single Meter';

/** Residential / mixed average tariff (IQD/kWh) for invoice preview */
export const TARIFF_IQD_PER_KWH = 120;

export function getMetersInScope(type: BillingScopeType, value: string): SmartMeter[] {
  if (!value && type !== 'National') return [];
  switch (type) {
    case 'National':
      return [...METER_POOL];
    case 'Company':
      return METER_POOL.filter(m => m.company === value);
    case 'Governorate':
      return METER_POOL.filter(m => m.governorate === value);
    case 'Feeder':
      return METER_POOL.filter(m => m.feeder === value);
    case 'Single Meter':
      return METER_POOL.filter(m => m.meterNo === value);
    default:
      return [];
  }
}

export function computeMeterBillingStats(meters: SmartMeter[]) {
  const total = meters.length;
  const approved = meters.filter(m => m.billingStatus === 'Ready').length;
  const estimated = meters.filter(m => m.billingStatus === 'Estimated').length;
  const exceptions = meters.filter(
    m =>
      m.billingStatus === 'Pending VEE' ||
      m.billingStatus === 'Rejected' ||
      m.readStatus === 'Missing' ||
      m.readStatus === 'Failed',
  ).length;
  const readiness = total ? parseFloat(((approved / total) * 100).toFixed(1)) : 0;
  const billableMeters = meters.filter(
    m => m.billingStatus === 'Ready' || m.billingStatus === 'Estimated',
  );
  const totalConsumptionKwh = parseFloat(
    meters.reduce((s, m) => s + m.monthlyConsumptionKwh, 0).toFixed(1),
  );
  const billableKwh = parseFloat(
    billableMeters.reduce((s, m) => s + m.monthlyConsumptionKwh, 0).toFixed(1),
  );
  const totalAmountIqd = Math.round(billableKwh * TARIFF_IQD_PER_KWH);
  return {
    total,
    approved,
    estimated,
    exceptions,
    readiness,
    totalConsumptionKwh,
    billableKwh,
    totalAmountIqd,
  };
}

export function buildBillingLineItems(meters: SmartMeter[]): (BillingLineItem & { id: string })[] {
  return meters.map(m => {
    const consumption = m.monthlyConsumptionKwh;
    const billable = m.billingStatus === 'Ready' || m.billingStatus === 'Estimated';
    return {
      id: m.id,
      meterNo: m.meterNo,
      customerAccountNo: m.customerAccountNo,
      customerName: m.customerName,
      governorate: m.governorate,
      feeder: m.feeder,
      previousKwh: m.previousReadingKwh,
      currentKwh: m.lastReadingKwh,
      consumptionKwh: consumption,
      billingStatus: m.billingStatus,
      amountIqd: billable ? Math.round(consumption * TARIFF_IQD_PER_KWH) : 0,
    };
  });
}

export function resolveScopeLabel(type: BillingScopeType, value: string): string {
  if (type === 'National') return 'National (all meters)';
  if (type === 'Single Meter') return value;
  return value;
}

export function createBillingBatch(
  meters: SmartMeter[],
  cycle: string,
  scopeType: BillingScopeType,
  scopeLabel: string,
  id: string,
): BillingBatch {
  const stats = computeMeterBillingStats(meters);
  const ref = meters[0];
  const company =
    scopeType === 'National'
      ? 'Ministry of Electricity — National'
      : ref?.company ?? DISTRIBUTION_COMPANIES[0].name;
  const governorate =
    scopeType === 'National'
      ? 'All Governorates'
      : scopeType === 'Feeder'
        ? ref?.governorate ?? scopeLabel
        : scopeType === 'Single Meter'
          ? ref?.governorate ?? '—'
          : scopeLabel;

  return {
    id,
    cycle,
    company,
    governorate,
    approvedReads: stats.approved,
    estimatedReads: stats.estimated,
    exceptions: stats.exceptions,
    totalMeters: stats.total,
    exportStatus: 'Pending',
    billingSyncStatus: stats.exceptions > 0 ? 'Pending' : 'Ready',
    generatedAt: dataAnchorNow().toISOString(),
    readiness: stats.readiness,
    scopeType,
    scopeLabel,
    feeder: scopeType === 'Feeder' ? scopeLabel : ref?.feeder ?? '',
    meterNo: scopeType === 'Single Meter' ? scopeLabel : undefined,
    totalConsumptionKwh: stats.totalConsumptionKwh,
    totalAmountIqd: stats.totalAmountIqd,
  };
}

function historicalStats(meters: SmartMeter[], seed: number) {
  const total = meters.length;
  const factor = 0.88 + seededRandom(seed) * 0.1;
  const approved = Math.max(0, Math.min(total, Math.floor(meters.filter(m => m.billingStatus === 'Ready').length * factor)));
  const estimated = Math.min(total - approved, Math.floor(seededRandom(seed + 1) * 2));
  const exceptions = Math.max(0, total - approved - estimated);
  const readiness = total ? parseFloat(((approved / total) * 100).toFixed(1)) : 0;
  const totalConsumptionKwh = parseFloat(
    (meters.reduce((s, m) => s + m.monthlyConsumptionKwh, 0) * (0.92 + seededRandom(seed + 2) * 0.06)).toFixed(1),
  );
  const billableKwh = parseFloat((approved * (totalConsumptionKwh / total || 0)).toFixed(1));
  return {
    total,
    approved,
    estimated,
    exceptions,
    readiness,
    totalConsumptionKwh,
    billableKwh: billableKwh,
    totalAmountIqd: Math.round(billableKwh * TARIFF_IQD_PER_KWH),
  };
}

/** Initial batches — current cycle uses live meter status (matches dashboard) */
export function buildInitialBillingBatches(): BillingBatch[] {
  const cycles = getBillingCycles();
  const current = getCurrentBillingCycle();

  return cycles.flatMap((cycle, ci) =>
    DISTRIBUTION_COMPANIES.flatMap(c =>
      c.governorates.map((gov, gi) => {
        const govMeters = METER_POOL.filter(m => m.governorate === gov);
        const seed = c.id.length * 17 + ci * 31 + gi * 11;
        const isCurrent = cycle === current;
        const stats = isCurrent
          ? computeMeterBillingStats(govMeters)
          : historicalStats(govMeters, seed);
        const exported = !isCurrent;

        return {
          id: `BB-${c.id}-${ci}-${gi}`,
          cycle,
          company: c.name,
          governorate: gov,
          approvedReads: stats.approved,
          estimatedReads: stats.estimated,
          exceptions: stats.exceptions,
          totalMeters: stats.total,
          exportStatus: exported ? 'Exported' : 'Pending',
          billingSyncStatus: exported ? 'Exported' : stats.exceptions > 0 ? 'Pending' : 'Ready',
          generatedAt: isCurrent ? dataAnchorNow().toISOString() : new Date(dataAnchorMs() - (cycles.length - ci) * 28 * 86400000).toISOString(),
          readiness: stats.readiness,
          scopeType: 'Governorate' as const,
          scopeLabel: gov,
          totalConsumptionKwh: stats.totalConsumptionKwh,
          totalAmountIqd: stats.totalAmountIqd,
        };
      }),
    ),
  );
}

export function aggregateBatchStats(batches: BillingBatch[]) {
  const approved = batches.reduce((s, b) => s + b.approvedReads, 0);
  const estimated = batches.reduce((s, b) => s + b.estimatedReads, 0);
  const exceptions = batches.reduce((s, b) => s + b.exceptions, 0);
  const totalMeters = batches.reduce((s, b) => s + b.totalMeters, 0);
  const totalConsumptionKwh = parseFloat(
    batches.reduce((s, b) => s + (b.totalConsumptionKwh ?? 0), 0).toFixed(1),
  );
  const totalAmountIqd = batches.reduce((s, b) => s + (b.totalAmountIqd ?? 0), 0);
  const readiness = totalMeters ? parseFloat(((approved / totalMeters) * 100).toFixed(1)) : 0;
  return { approved, estimated, exceptions, totalMeters, readiness, totalConsumptionKwh, totalAmountIqd };
}

export function nationalBillingKpisForCycle(cycle: string, batches: BillingBatch[]) {
  const cycleBatches = batches.filter(b => b.cycle === cycle);
  const isCurrent = cycle === getCurrentBillingCycle();
  if (isCurrent) {
    const live = computeMeterBillingStats(METER_POOL);
    return {
      billingReadyReads: live.approved,
      readsUnderVee: live.exceptions,
      estimatedReads: live.estimated,
      totalMeters: live.total,
      totalConsumptionKwh: live.totalConsumptionKwh,
      totalAmountIqd: live.totalAmountIqd,
    };
  }
  const agg = aggregateBatchStats(cycleBatches);
  return {
    billingReadyReads: agg.approved,
    readsUnderVee: agg.exceptions,
    estimatedReads: agg.estimated,
    totalMeters: agg.totalMeters,
    totalConsumptionKwh: agg.totalConsumptionKwh,
    totalAmountIqd: agg.totalAmountIqd,
  };
}

export function generateBillingRunNo(): string {
  const d = dataAnchorNow();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `BL-${date}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

export const ALL_FEEDERS = [...new Set(METER_POOL.map(m => m.feeder))].sort();
export const ALL_METER_OPTIONS = METER_POOL.map(m => ({
  value: m.meterNo,
  label: `${m.meterNo} — ${m.customerName} (${m.governorate})`,
}));
