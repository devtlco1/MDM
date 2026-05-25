export * from './companies';
export * from './meters';
export * from './meter-config';
export * from './timeline';

import { hoursAgo, daysAgo, generateOrderNo, seededRandom, randomIraqiName } from '@/lib/utils';
import { NATIONAL_KPIS, DISTRIBUTION_COMPANIES } from './companies';
import { METER_POOL, generateMeterPool } from './meters';
import { TOTAL_DEPLOYED_METERS, GOVERNORATE_DEPLOYMENT, GOVERNORATE_NETWORK } from './meter-config';
import { getBillingCycles, getCurrentBillingCycle, randomInHistoryWindow } from './timeline';
import { buildInitialBillingBatches } from '@/lib/billing-engine';
import type {
  ReadCampaign, VeeException, BillingBatch, RevenueProtectionCase,
  EnergyBalanceNode, ServiceOrder, EventAlarm, HesGateway, AuditLog,
  IntegrationSystem, WorkQueueItem, AssetItem,
} from '@/types';

function pickMeter(seed: number) {
  return METER_POOL[Math.floor(seededRandom(seed) * METER_POOL.length)];
}

function campaignNo(iso: string, seq: number) {
  return `RC-${iso.slice(0, 10).replace(/-/g, '')}-${String(seq).padStart(4, '0')}`;
}

// ─── Read Campaigns (last ~2 months) ───────────────────────────────────────
export const INITIAL_CAMPAIGNS: ReadCampaign[] = [
  (() => { const t = randomInHistoryWindow(101); return {
    id: 'C1', campaignNo: campaignNo(t, 41), scope: 'National', readType: 'Billing Cycle Read',
    executionMode: 'Immediate', status: 'Completed', queued: 0, completed: TOTAL_DEPLOYED_METERS,
    failed: 3, retrying: 0, total: TOTAL_DEPLOYED_METERS, startedAt: t,
    estimatedTimeRemaining: '0m', createdBy: 'System Scheduler',
  }; })(),
  (() => { const t = randomInHistoryWindow(102); return {
    id: 'C2', campaignNo: campaignNo(t, 40), scope: 'Baghdad Distribution Company',
    readType: 'Daily Consumption', executionMode: 'Scheduled', status: 'Completed',
    queued: 0, completed: 12, failed: 1, retrying: 0, total: 12,
    startedAt: t, estimatedTimeRemaining: '0m', createdBy: 'Baghdad Operator',
    company: 'Baghdad Distribution Company', governorate: 'Baghdad',
  }; })(),
  (() => { const t = randomInHistoryWindow(103); return {
    id: 'C3', campaignNo: campaignNo(t, 38), scope: 'Middle Euphrates Distribution Company',
    readType: 'Load Profile', executionMode: 'Immediate', status: 'Completed',
    queued: 0, completed: 12, failed: 0, retrying: 0, total: 12,
    startedAt: t, estimatedTimeRemaining: '0m', createdBy: 'Najaf Operator',
    company: 'Middle Euphrates Distribution Company', governorate: 'Najaf',
  }; })(),
  (() => { const t = randomInHistoryWindow(104); return {
    id: 'C4', campaignNo: campaignNo(t, 37), scope: 'North Distribution Company',
    readType: 'Event Log Read', executionMode: 'Retry Failed Meters', status: 'Partial',
    queued: 1, completed: 10, failed: 1, retrying: 1, total: 11,
    startedAt: t, estimatedTimeRemaining: '5m', createdBy: 'North DC Supervisor',
    company: 'North Distribution Company', governorate: 'Nineveh',
  }; })(),
  (() => { const t = hoursAgo(6); return {
    id: 'C5', campaignNo: campaignNo(t, 35), scope: 'Middle Distribution Company',
    readType: 'Instant Register Read', executionMode: 'Immediate', status: 'In Progress',
    queued: 2, completed: 8, failed: 1, retrying: 0, total: 11,
    startedAt: t, estimatedTimeRemaining: '3m', createdBy: 'Kut Operator',
    company: 'Middle Distribution Company', governorate: 'Wasit',
  }; })(),
];

// ─── VEE Exceptions ────────────────────────────────────────────────────────
const VEE_TYPES = ['Missing Interval', 'Negative Consumption', 'Zero Consumption', 'High Consumption Spike', 'Meter Rollover', 'Communication Gap'];
const VEE_ACTIONS = ['Estimate using profile average', 'Flag for field inspection', 'Request re-read from HES'];

export const VEE_EXCEPTIONS: VeeException[] = METER_POOL
  .filter(m => m.billingStatus === 'Pending VEE' || m.readStatus === 'Missing' || m.readStatus === 'Failed')
  .slice(0, 14)
  .map((m, i) => ({
    id: `VEE-${i + 1}`,
    meterNo: m.meterNo,
    customerAccountNo: m.customerAccountNo,
    exceptionType: VEE_TYPES[i % VEE_TYPES.length],
    severity: (['Critical', 'High', 'Medium', 'Low'] as const)[i % 4],
    detectedAt: randomInHistoryWindow(i + 200),
    currentValue: parseFloat((m.monthlyConsumptionKwh * 0.9).toFixed(1)),
    expectedRange: `${Math.floor(m.monthlyConsumptionKwh * 0.5)} – ${Math.floor(m.monthlyConsumptionKwh * 1.4)} kWh`,
    status: (['Open', 'Under Review', 'Approved', 'Estimated'] as const)[i % 4],
    assignedTo: randomIraqiName(i + 3),
    recommendedAction: VEE_ACTIONS[i % VEE_ACTIONS.length],
    company: m.company,
    governorate: m.governorate,
  }));

// ─── Billing Batches (aligned with live meter reads for current cycle) ─────
export const BILLING_BATCHES: BillingBatch[] = buildInitialBillingBatches();

// ─── Revenue Protection ──────────────────────────────────────────────────────
const RP_TYPES = ['Meter Cover Open', 'Reverse Energy', 'Magnetic Tamper', 'Bypass Suspected', 'Disconnected But Consuming'];

/** Per-case IQD exposure — sums to 4,500,000 national total */
const RP_IMPACT_IQD = [
  420_000, 400_000, 395_000, 380_000, 375_000, 370_000,
  365_000, 360_000, 355_000, 350_000, 345_000, 335_000,
];

export const RP_CASES: RevenueProtectionCase[] = METER_POOL
  .filter(m => m.tamperStatus !== 'Clear')
  .concat(METER_POOL.filter(m => m.relayStatus === 'Disconnected' && m.monthlyConsumptionKwh > 200).slice(0, 3))
  .slice(0, 12)
  .map((m, i) => {
    const lossKwh = Math.floor(m.monthlyConsumptionKwh * 0.08 + 45 + i * 3);
    return {
      id: `RPC-${i + 1}`,
      caseNo: `RP-2026-${String(i + 1).padStart(4, '0')}`,
      meterNo: m.meterNo,
      customerAccountNo: m.customerAccountNo,
      transformer: m.transformer,
      feeder: m.feeder,
      caseType: RP_TYPES[i % RP_TYPES.length],
      severity: (['Critical', 'High', 'Medium'] as const)[i % 3],
      estimatedLossKwh: lossKwh,
      estimatedRevenueImpact: RP_IMPACT_IQD[i] ?? 300_000,
      status: (['Open', 'Under Investigation', 'Field Assigned', 'Resolved'] as const)[i % 4],
      assignedTeam: `${m.governorate} Revenue Unit`,
      openedAt: randomInHistoryWindow(i + 400),
      company: m.company,
      governorate: m.governorate,
    };
  });

// ─── Energy Balance (from 57 smart meters — company level for reports) ───────
export { ENERGY_BALANCE_COMPANY_NODES as ENERGY_BALANCE_NODES } from '@/lib/energy-balance';

// ─── Service Orders ────────────────────────────────────────────────────────
const SO_TYPES = ['Remote Disconnect', 'Remote Reconnect', 'Relay Status Check', 'Demand Reset'];

export const SERVICE_ORDERS: ServiceOrder[] = Array.from({ length: 12 }, (_, i) => {
  const m = pickMeter(i * 7 + 2);
  const type = SO_TYPES[i % SO_TYPES.length];
  const exStatus = (['Executed', 'Verified', 'Sent to HES', 'Queued'] as const)[i % 4];
  const createdAt = randomInHistoryWindow(i + 500);
  return {
    id: `SO-${i + 1}`,
    orderNo: generateOrderNo('SO', i + 1),
    type,
    meterNo: m.meterNo,
    customerAccountNo: m.customerAccountNo,
    customerName: m.customerName,
    reason: type.includes('Disconnect') ? 'Non-payment' : 'Customer request',
    approvalStatus: i % 5 === 0 ? 'Pending' : 'Approved',
    executionStatus: exStatus,
    currentStep: exStatus,
    requestedBy: randomIraqiName(i),
    approvedBy: randomIraqiName(i + 1),
    createdAt,
    completedAt: exStatus === 'Verified' ? hoursAgo(i) : '',
    company: m.company,
    governorate: m.governorate,
    priority: i < 2 ? 'Urgent' : 'Normal',
  };
});

// ─── Events & Alarms ──────────────────────────────────────────────────────
const EVENT_TYPES = ['Power Outage', 'Cover Open', 'Magnetic Field', 'Communication Lost', 'Relay Operation Failed'];

export const EVENTS_ALARMS: EventAlarm[] = Array.from({ length: 18 }, (_, i) => {
  const m = pickMeter(i * 11 + 5);
  const type = EVENT_TYPES[i % EVENT_TYPES.length];
  const isTamper = ['Cover Open', 'Magnetic Field'].includes(type);
  return {
    id: `EVT-${i + 1}`,
    eventNo: `ALM-2026-${String(i + 1).padStart(4, '0')}`,
    type,
    severity: isTamper ? 'High' : (['Critical', 'Medium', 'Low'] as const)[i % 3],
    meterNo: m.meterNo,
    customerAccountNo: m.customerAccountNo,
    location: m.sector,
    company: m.company,
    governorate: m.governorate,
    feeder: m.feeder,
    detectedAt: randomInHistoryWindow(i + 600),
    status: (['Active', 'Acknowledged', 'Resolved'] as const)[i % 3],
    source: 'Sunrise HES',
    acknowledgedBy: i % 2 === 0 ? randomIraqiName(i) : undefined,
  };
});

// ─── HES — Sunrise only ────────────────────────────────────────────────────
export const HES_GATEWAYS: HesGateway[] = [
  {
    id: 'HES-1',
    name: 'Sunrise HES',
    vendor: 'Sunrise Smart Technology',
    status: 'Connected',
    connectedMeters: TOTAL_DEPLOYED_METERS,
    lastSync: hoursAgo(0.05),
    inboundReads: TOTAL_DEPLOYED_METERS - 4,
    failedReads: 4,
    averageLatency: 186,
    queueDepth: 2,
    apiHealth: 99.1,
    protocol: 'DLMS/COSEM',
    endpoint: 'hes.sunrise.iq:8443',
    region: 'Baghdad · Najaf · Wasit · Nineveh · Maysan',
  },
];

// ─── Integration — Sunrise HES only ────────────────────────────────────────
export const INTEGRATION_SYSTEMS: IntegrationSystem[] = [
  {
    id: 'INT-HES-1',
    name: 'Sunrise HES',
    category: 'Head End System',
    status: 'Connected',
    lastSync: hoursAgo(0.05),
    direction: 'Bidirectional',
    protocol: 'DLMS/COSEM over TLS',
    queue: 2,
    errorRate: 0.2,
    owner: 'MDMS Operations — MOE',
    description: 'National smart meter head-end — sole active integration',
  },
];

// ─── Audit Logs ────────────────────────────────────────────────────────────
const AUDIT_ACTIONS = ['Remote Disconnect Executed', 'Meter Read Requested', 'VEE Exception Approved', 'Billing Export Initiated', 'Relay Status Changed', 'Campaign Launched'];

export const AUDIT_LOGS: AuditLog[] = Array.from({ length: 24 }, (_, i) => {
  const m = pickMeter(i * 13);
  return {
    id: `AUD-${i + 1}`,
    timestamp: randomInHistoryWindow(i + 700),
    user: 'Ministry.Operator',
    role: 'Ministry Operator',
    action: AUDIT_ACTIONS[i % AUDIT_ACTIONS.length],
    entity: 'SmartMeter',
    entityId: m.meterNo,
    result: 'Success',
    ipAddress: `10.12.${(i % 20) + 1}.${(i % 200) + 10}`,
    details: `Action on meter ${m.meterNo} — ${m.governorate}`,
    company: m.company,
  };
});

// ─── Work Queue ────────────────────────────────────────────────────────────
export const WORK_QUEUE: WorkQueueItem[] = [
  ...VEE_EXCEPTIONS.slice(0, 6).map((v, i) => ({
    id: `WQ-${i + 1}`,
    taskNo: `TASK-2026-${String(i + 1).padStart(4, '0')}`,
    type: 'VEE Exception Review',
    priority: v.severity === 'Critical' ? 'Urgent' as const : 'High' as const,
    status: 'Pending' as const,
    assignedTo: v.assignedTo,
    createdAt: v.detectedAt,
    dueDate: daysAgo(-2),
    description: `Review ${v.exceptionType} for ${v.meterNo}`,
    relatedEntity: 'SmartMeter',
    relatedEntityId: v.meterNo,
  })),
  ...RP_CASES.slice(0, 4).map((c, i) => ({
    id: `WQ-V-${i + 7}`,
    taskNo: `TASK-2026-${String(i + 7).padStart(4, '0')}`,
    type: 'Revenue Case Review',
    priority: 'High' as const,
    status: 'In Progress' as const,
    assignedTo: c.assignedTeam,
    createdAt: c.openedAt,
    dueDate: daysAgo(-1),
    description: `${c.caseType} — ${c.meterNo}`,
    relatedEntity: 'SmartMeter',
    relatedEntityId: c.meterNo,
  })),
];

// ─── Asset Registry ────────────────────────────────────────────────────────
function buildAssetRegistry(): AssetItem[] {
  const meterAssets: AssetItem[] = METER_POOL.map((m, i) => ({
    id: `AST-M-${String(i + 1).padStart(4, '0')}`,
    assetNo: `ASSET-M-${String(i + 1).padStart(4, '0')}`,
    type: 'Smart Meter' as const,
    manufacturer: 'Sunrise Smart',
    model: m.meterType,
    serialNo: m.meterNo,
    status: m.communicationStatus === 'Offline' ? 'Faulty' as const : 'Active' as const,
    location: `${m.sector}, ${m.governorate}`,
    company: m.company,
    governorate: m.governorate,
    installedDate: m.installDate,
    warrantyExpiry: new Date(new Date(m.installDate).getFullYear() + 3, 11, 31).toISOString().split('T')[0],
    firmware: m.firmware,
  }));

  const commAssets: AssetItem[] = METER_POOL.map((m, i) => ({
    id: `AST-C-${String(i + 1).padStart(4, '0')}`,
    assetNo: `ASSET-C-${String(i + 1).padStart(4, '0')}`,
    type: 'Communication Module' as const,
    manufacturer: 'Sunrise Smart',
    model: 'GPRS / 4G Module',
    serialNo: `COM-${m.meterNo}`,
    status: m.communicationStatus === 'Offline' ? 'Faulty' as const : 'Active' as const,
    location: `${m.sector}, ${m.governorate} · paired ${m.meterNo}`,
    company: m.company,
    governorate: m.governorate,
    installedDate: m.installDate,
    warrantyExpiry: new Date(new Date(m.installDate).getFullYear() + 2, 11, 31).toISOString().split('T')[0],
    firmware: 'v2.1.4',
  }));

  const networkAssets: AssetItem[] = GOVERNORATE_DEPLOYMENT.flatMap((deploy, gi) => {
    const net = GOVERNORATE_NETWORK[deploy.key];
    const company = DISTRIBUTION_COMPANIES.find(c => c.id === deploy.companyId)!;
    const govMeters = METER_POOL.filter(m => m.governorate === deploy.key);
    const installed = govMeters[0]?.installDate ?? '2026-03-01';

    const feeder: AssetItem = {
      id: `AST-F-${deploy.key}`,
      assetNo: `ASSET-F-${String(gi + 1).padStart(2, '0')}`,
      type: 'Feeder',
      manufacturer: 'National Grid Equipment',
      model: '11 kV Distribution Feeder',
      serialNo: net.feeder,
      status: 'Active',
      location: `${net.substation} · ${deploy.label}`,
      company: company.name,
      governorate: deploy.key,
      installedDate: installed,
      warrantyExpiry: '2029-12-31',
    };

    const transformer: AssetItem = {
      id: `AST-T-${deploy.key}`,
      assetNo: `ASSET-T-${String(gi + 1).padStart(2, '0')}`,
      type: 'Transformer',
      manufacturer: 'National Grid Equipment',
      model: '11/0.4 kV Distribution Transformer',
      serialNo: net.transformer,
      status: 'Active',
      location: `${net.feeder} · ${deploy.label} · ${govMeters.length} meters`,
      company: company.name,
      governorate: deploy.key,
      installedDate: installed,
      warrantyExpiry: '2030-06-30',
    };

    return [feeder, transformer];
  });

  return [...meterAssets, ...commAssets, ...networkAssets];
}

export const ASSET_ITEMS: AssetItem[] = buildAssetRegistry();
