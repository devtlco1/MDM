// Central data exports
export * from './companies';
export * from './meters';

import { hoursAgo, daysAgo, generateOrderNo, seededRandom, randomIraqiName } from '@/lib/utils';
import type { ReadCampaign, VeeException, BillingBatch, RevenueProtectionCase, EnergyBalanceNode, ServiceOrder, EventAlarm, HesGateway, AuditLog, IntegrationSystem, WorkQueueItem, AssetItem } from '@/types';

// ─── Read Campaigns ────────────────────────────────────────────────────────
export const INITIAL_CAMPAIGNS: ReadCampaign[] = [
  { id: 'C1', campaignNo: 'RC-20260518-0041', scope: 'National', readType: 'Billing Cycle Read', executionMode: 'Immediate', status: 'Completed', queued: 0, completed: 98687, failed: 3541, retrying: 0, total: 98687, startedAt: hoursAgo(3), estimatedTimeRemaining: '0m', createdBy: 'System Scheduler' },
  { id: 'C2', campaignNo: 'RC-20260518-0040', scope: 'Baghdad Distribution Company', readType: 'Daily Consumption', executionMode: 'Scheduled', status: 'In Progress', queued: 4200, completed: 18300, failed: 315, retrying: 182, total: 24815, startedAt: hoursAgo(1), estimatedTimeRemaining: '14m', createdBy: 'Baghdad Operator', company: 'Baghdad Distribution Company' },
  { id: 'C3', campaignNo: 'RC-20260517-0038', scope: 'South Distribution Company', readType: 'Load Profile', executionMode: 'Immediate', status: 'Completed', queued: 0, completed: 18604, failed: 1146, retrying: 0, total: 18604, startedAt: daysAgo(1), estimatedTimeRemaining: '0m', createdBy: 'South DC Supervisor' },
  { id: 'C4', campaignNo: 'RC-20260517-0037', scope: 'North Distribution Company', readType: 'Event Log Read', executionMode: 'Retry Failed Meters', status: 'Partial', queued: 214, completed: 15830, failed: 1886, retrying: 214, total: 17930, startedAt: daysAgo(1), estimatedTimeRemaining: '8m', createdBy: 'North DC Supervisor' },
  { id: 'C5', campaignNo: 'RC-20260516-0035', scope: 'Middle Distribution Company', readType: 'Instant Register Read', executionMode: 'Immediate', status: 'Completed', queued: 0, completed: 17932, failed: 748, retrying: 0, total: 17932, startedAt: daysAgo(2), estimatedTimeRemaining: '0m', createdBy: 'Middle DC Operator' },
];

// ─── VEE Exceptions ────────────────────────────────────────────────────────
const VEE_TYPES = ['Missing Interval', 'Negative Consumption', 'Zero Consumption', 'High Consumption Spike', 'Meter Rollover', 'Duplicate Read', 'Time Drift', 'Communication Gap'];
const VEE_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'] as const;
const VEE_STATUSES = ['Open', 'Under Review', 'Approved', 'Estimated', 'Edited'] as const;
const VEE_COMPANIES = ['Baghdad Distribution Company', 'South Distribution Company', 'North Distribution Company', 'Middle Distribution Company', 'Middle Euphrates Distribution Company'];
const VEE_GOVS = ['Baghdad', 'Basra', 'Nineveh', 'Diyala', 'Najaf'];
const VEE_ACTIONS = ['Estimate using profile average', 'Apply meter rollover algorithm', 'Flag for field inspection', 'Use previous day consumption', 'Recalculate from register delta', 'Request re-read from HES'];

export const VEE_EXCEPTIONS: VeeException[] = Array.from({ length: 40 }, (_, i) => {
  const seed = i * 71 + 13;
  return {
    id: `VEE-${i + 1}`,
    meterNo: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed) * 98000) + 100).padStart(6, '0')}`,
    customerAccountNo: `IQ-AC-${String(Math.floor(seededRandom(seed + 1) * 90000) + 10000).padStart(8, '0')}`,
    exceptionType: VEE_TYPES[Math.floor(seededRandom(seed + 2) * VEE_TYPES.length)],
    severity: VEE_SEVERITIES[Math.floor(seededRandom(seed + 3) * 4)],
    detectedAt: new Date(Date.now() - seededRandom(seed + 4) * 86400000 * 7).toISOString(),
    currentValue: parseFloat((seededRandom(seed + 5) * 2000).toFixed(1)),
    expectedRange: `${(seededRandom(seed + 6) * 300 + 50).toFixed(0)} – ${(seededRandom(seed + 6) * 300 + 400).toFixed(0)} kWh`,
    status: VEE_STATUSES[Math.floor(seededRandom(seed + 7) * VEE_STATUSES.length)],
    assignedTo: randomIraqiName(seed + 8),
    recommendedAction: VEE_ACTIONS[Math.floor(seededRandom(seed + 9) * VEE_ACTIONS.length)],
    company: VEE_COMPANIES[Math.floor(seededRandom(seed + 10) * 5)],
    governorate: VEE_GOVS[Math.floor(seededRandom(seed + 11) * 5)],
  };
});

// ─── Billing Batches ───────────────────────────────────────────────────────
import { DISTRIBUTION_COMPANIES } from './companies';

export const BILLING_BATCHES: BillingBatch[] = DISTRIBUTION_COMPANIES.flatMap(c =>
  c.governorates.map((gov, gi) => {
    const seed = c.id.length * 31 + gi * 17;
    const total = Math.floor(c.totalMeters / c.governorates.length);
    const approved = Math.floor(total * (0.82 + seededRandom(seed) * 0.1));
    const estimated = Math.floor(total * (0.05 + seededRandom(seed + 1) * 0.05));
    const exceptions = total - approved - estimated;
    return {
      id: `BB-${c.id}-${gi + 1}`,
      cycle: 'May 2026',
      company: c.name,
      governorate: gov,
      approvedReads: approved,
      estimatedReads: estimated,
      exceptions: Math.max(0, exceptions),
      totalMeters: total,
      exportStatus: seededRandom(seed + 2) < 0.3 ? 'Exported' : seededRandom(seed + 2) < 0.7 ? 'Pending' : 'In Progress',
      billingSyncStatus: seededRandom(seed + 3) < 0.25 ? 'Exported' : seededRandom(seed + 3) < 0.6 ? 'Ready' : 'Pending VEE',
      generatedAt: new Date(Date.now() - seededRandom(seed + 4) * 86400000 * 3).toISOString(),
      readiness: parseFloat(((approved / total) * 100).toFixed(1)),
    } as BillingBatch;
  })
);

// ─── Revenue Protection Cases ──────────────────────────────────────────────
const RP_TYPES = ['Meter Cover Open', 'Terminal Cover Open', 'Reverse Energy', 'Magnetic Tamper', 'Neutral Missing', 'Bypass Suspected', 'Zero Consumption With Active Supply', 'Disconnected But Consuming', 'High Loss Transformer'];
const RP_STATUSES = ['Open', 'Under Investigation', 'Field Assigned', 'Resolved', 'Escalated'] as const;
const RP_TEAMS = ['Al-Karkh Field Team', 'Basra Revenue Unit', 'North Investigations', 'Central VEE Team', 'Ministry Audit Unit'];

export const RP_CASES: RevenueProtectionCase[] = Array.from({ length: 35 }, (_, i) => {
  const seed = i * 53 + 7;
  const company = DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed) * 5)];
  const gov = company.governorates[Math.floor(seededRandom(seed + 1) * company.governorates.length)];
  const lossKwh = Math.floor(seededRandom(seed + 2) * 15000 + 500);
  return {
    id: `RPC-${i + 1}`,
    caseNo: `RP-2026-${String(i + 1).padStart(4, '0')}`,
    meterNo: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed + 3) * 90000) + 1000).padStart(6, '0')}`,
    customerAccountNo: `IQ-AC-${String(Math.floor(seededRandom(seed + 4) * 90000) + 10000).padStart(8, '0')}`,
    transformer: `DT-${company.id}-${String(Math.floor(seededRandom(seed + 5) * 900) + 100).padStart(5, '0')}`,
    feeder: `${company.id}-11-${String(Math.floor(seededRandom(seed + 6) * 90) + 10).padStart(3, '0')}`,
    caseType: RP_TYPES[Math.floor(seededRandom(seed + 7) * RP_TYPES.length)],
    severity: (['Critical', 'High', 'Medium', 'Low'] as const)[Math.floor(seededRandom(seed + 8) * 4)],
    estimatedLossKwh: lossKwh,
    estimatedRevenueImpact: Math.floor(lossKwh * 85000),
    status: RP_STATUSES[Math.floor(seededRandom(seed + 9) * RP_STATUSES.length)],
    assignedTeam: RP_TEAMS[Math.floor(seededRandom(seed + 10) * RP_TEAMS.length)],
    openedAt: new Date(Date.now() - seededRandom(seed + 11) * 86400000 * 30).toISOString(),
    company: company.name,
    governorate: gov,
  };
});

// ─── Energy Balance Nodes ──────────────────────────────────────────────────
export const ENERGY_BALANCE_NODES: EnergyBalanceNode[] = DISTRIBUTION_COMPANIES.map((c, ci) => {
  const seed = ci * 29 + 3;
  const inputMwh = Math.floor(seededRandom(seed) * 20000 + 10000);
  const techLoss = parseFloat((seededRandom(seed + 1) * 8 + 3).toFixed(1));
  const ntlLoss = parseFloat((seededRandom(seed + 2) * 18 + 5).toFixed(1));
  const totalLoss = parseFloat((techLoss + ntlLoss).toFixed(1));
  const meteredMwh = Math.floor(inputMwh * (1 - totalLoss / 100));
  return {
    id: `EB-${c.id}`,
    level: 'Company' as const,
    company: c.name,
    governorate: '',
    substation: '',
    feeder: '',
    transformer: '',
    inputEnergyMwh: inputMwh,
    meteredEnergyMwh: meteredMwh,
    technicalLossPercent: techLoss,
    nonTechnicalLossPercent: ntlLoss,
    totalLossPercent: totalLoss,
    lossEnergyMwh: inputMwh - meteredMwh,
    riskLevel: totalLoss > 30 ? 'Critical' : totalLoss > 20 ? 'High' : totalLoss > 12 ? 'Medium' : 'Low',
    customerCount: c.totalMeters,
  };
});

// ─── Service Orders ────────────────────────────────────────────────────────
const SO_TYPES = ['Remote Disconnect', 'Remote Reconnect', 'Relay Status Check', 'Demand Reset', 'Tariff Update', 'Clock Synchronization', 'Load Limitation', 'Firmware Status Check'];
const SO_EXEC_STATUSES: ServiceOrder['executionStatus'][] = ['Executed', 'Verified', 'Sent to HES', 'Queued', 'Failed'];
const SO_REASONS = ['Non-payment', 'Tamper confirmed', 'Customer request', 'Court order', 'Safety hazard', 'Meter upgrade', 'Tariff change'];

export const SERVICE_ORDERS: ServiceOrder[] = Array.from({ length: 30 }, (_, i) => {
  const seed = i * 61 + 19;
  const company = DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed) * 5)];
  const gov = company.governorates[Math.floor(seededRandom(seed + 1) * company.governorates.length)];
  const type = SO_TYPES[Math.floor(seededRandom(seed + 2) * SO_TYPES.length)];
  const exStatus = SO_EXEC_STATUSES[Math.floor(seededRandom(seed + 3) * SO_EXEC_STATUSES.length)];
  const createdAt = new Date(Date.now() - seededRandom(seed + 4) * 86400000 * 14).toISOString();
  return {
    id: `SO-${i + 1}`,
    orderNo: generateOrderNo('SO', i + 1),
    type,
    meterNo: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed + 5) * 90000) + 1000).padStart(6, '0')}`,
    customerAccountNo: `IQ-AC-${String(Math.floor(seededRandom(seed + 6) * 90000) + 10000).padStart(8, '0')}`,
    customerName: randomIraqiName(seed + 7),
    reason: SO_REASONS[Math.floor(seededRandom(seed + 8) * SO_REASONS.length)],
    approvalStatus: seededRandom(seed + 9) < 0.8 ? 'Approved' : 'Pending',
    executionStatus: exStatus,
    currentStep: exStatus,
    requestedBy: randomIraqiName(seed + 10),
    approvedBy: randomIraqiName(seed + 11),
    createdAt,
    completedAt: exStatus === 'Verified' ? new Date(Date.parse(createdAt) + 3600000).toISOString() : '',
    company: company.name,
    governorate: gov,
    priority: seededRandom(seed + 12) < 0.2 ? 'Urgent' : seededRandom(seed + 12) < 0.5 ? 'High' : 'Normal',
  };
});

// ─── Events & Alarms ──────────────────────────────────────────────────────
const EVENT_TYPES = ['Power Outage', 'Power Restore', 'Cover Open', 'Terminal Cover Open', 'Magnetic Field', 'Reverse Current', 'Over Voltage', 'Under Voltage', 'Over Load', 'Communication Lost', 'Relay Operation Failed', 'Clock Drift'];
const EVENT_STATUSES = ['Active', 'Acknowledged', 'Resolved'] as const;

export const EVENTS_ALARMS: EventAlarm[] = Array.from({ length: 50 }, (_, i) => {
  const seed = i * 43 + 11;
  const company = DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed) * 5)];
  const gov = company.governorates[Math.floor(seededRandom(seed + 1) * company.governorates.length)];
  const type = EVENT_TYPES[Math.floor(seededRandom(seed + 2) * EVENT_TYPES.length)];
  const isTamper = ['Cover Open', 'Magnetic Field', 'Reverse Current', 'Terminal Cover Open'].includes(type);
  return {
    id: `EVT-${i + 1}`,
    eventNo: `ALM-2026-${String(i + 1).padStart(5, '0')}`,
    type,
    severity: isTamper ? (seededRandom(seed + 3) < 0.5 ? 'Critical' : 'High') : (['Critical', 'High', 'Medium', 'Low', 'Info'] as const)[Math.floor(seededRandom(seed + 4) * 5)],
    meterNo: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed + 5) * 90000) + 1000).padStart(6, '0')}`,
    customerAccountNo: `IQ-AC-${String(Math.floor(seededRandom(seed + 6) * 90000) + 10000).padStart(8, '0')}`,
    location: gov,
    company: company.name,
    governorate: gov,
    feeder: `${company.id}-11-${String(Math.floor(seededRandom(seed + 7) * 90) + 10).padStart(3, '0')}`,
    detectedAt: new Date(Date.now() - seededRandom(seed + 8) * 86400000 * 5).toISOString(),
    status: EVENT_STATUSES[Math.floor(seededRandom(seed + 9) * 3)],
    source: seededRandom(seed + 10) < 0.6 ? 'HES Gateway' : seededRandom(seed + 10) < 0.8 ? 'MDMS VEE Engine' : 'Field Report',
    acknowledgedBy: seededRandom(seed + 11) < 0.5 ? randomIraqiName(seed + 12) : undefined,
  };
});

// ─── HES Gateways ─────────────────────────────────────────────────────────
export const HES_GATEWAYS: HesGateway[] = [
  { id: 'HES-1', name: 'Sunrise HES', vendor: 'Sunrise Smart Technology', status: 'Connected', connectedMeters: 42180, lastSync: new Date(Date.now() - 4 * 60000).toISOString(), inboundReads: 41850, failedReads: 1240, averageLatency: 214, queueDepth: 382, apiHealth: 98.7, protocol: 'DLMS/COSEM', endpoint: 'hes.sunrise.iq:8443', region: 'Baghdad, Middle Euphrates' },
  { id: 'HES-2', name: 'Itron HES', vendor: 'Itron Inc.', status: 'Connected', connectedMeters: 27930, lastSync: new Date(Date.now() - 9 * 60000).toISOString(), inboundReads: 27514, failedReads: 892, averageLatency: 318, queueDepth: 215, apiHealth: 97.2, protocol: 'ANSI C12.22', endpoint: 'hes.itron.iq:9443', region: 'South, North' },
  { id: 'HES-3', name: 'Fluentgrid UHES', vendor: 'Fluentgrid Limited', status: 'Degraded', connectedMeters: 17932, lastSync: new Date(Date.now() - 38 * 60000).toISOString(), inboundReads: 16480, failedReads: 3120, averageLatency: 892, queueDepth: 1840, apiHealth: 84.1, protocol: 'IEC 61968/61970', endpoint: 'uhes.fluentgrid.iq:7443', region: 'Middle (Diyala, Wasit, Anbar)' },
  { id: 'HES-4', name: 'Legacy AMR Import', vendor: 'Internal', status: 'Maintenance', connectedMeters: 8645, lastSync: new Date(Date.now() - 4 * 3600000).toISOString(), inboundReads: 0, failedReads: 0, averageLatency: 0, queueDepth: 0, apiHealth: 0, protocol: 'CSV/FTP', endpoint: 'amr-import.moe.gov.iq:21', region: 'Legacy AMR meters (pre-smart)' },
  { id: 'HES-5', name: 'Manual Field Import', vendor: 'Field Operations', status: 'Connected', connectedMeters: 2000, lastSync: new Date(Date.now() - 6 * 3600000).toISOString(), inboundReads: 1870, failedReads: 130, averageLatency: 0, queueDepth: 0, apiHealth: 100, protocol: 'Excel Upload', endpoint: 'N/A (manual upload portal)', region: 'Remote / disconnected areas' },
];

// ─── Audit Logs ────────────────────────────────────────────────────────────
const AUDIT_ACTIONS = ['Remote Disconnect Executed', 'Meter Read Requested', 'VEE Exception Approved', 'Billing Export Initiated', 'Alarm Acknowledged', 'Campaign Launched', 'User Login', 'Role Modified', 'Service Order Approved', 'Revenue Case Assigned'];
const AUDIT_ENTITIES = ['SmartMeter', 'ServiceOrder', 'VeeException', 'BillingBatch', 'EventAlarm', 'ReadCampaign', 'UserAccount', 'SystemRole'];
const AUDIT_USERS = ['Ministry.Operator', 'Baghdad.Supervisor', 'South.Operator', 'VEE.Analyst', 'Billing.Manager', 'System.Scheduler', 'Field.Engineer'];

export const AUDIT_LOGS: AuditLog[] = Array.from({ length: 60 }, (_, i) => {
  const seed = i * 37 + 5;
  return {
    id: `AUD-${i + 1}`,
    timestamp: new Date(Date.now() - seededRandom(seed) * 86400000 * 7).toISOString(),
    user: AUDIT_USERS[Math.floor(seededRandom(seed + 1) * AUDIT_USERS.length)],
    role: seededRandom(seed + 2) < 0.3 ? 'Ministry Operator' : seededRandom(seed + 2) < 0.6 ? 'Company Supervisor' : 'VEE Analyst',
    action: AUDIT_ACTIONS[Math.floor(seededRandom(seed + 3) * AUDIT_ACTIONS.length)],
    entity: AUDIT_ENTITIES[Math.floor(seededRandom(seed + 4) * AUDIT_ENTITIES.length)],
    entityId: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed + 5) * 90000) + 1000).padStart(6, '0')}`,
    result: seededRandom(seed + 6) < 0.9 ? 'Success' : seededRandom(seed + 6) < 0.97 ? 'Failed' : 'Pending',
    ipAddress: `10.${Math.floor(seededRandom(seed + 7) * 255)}.${Math.floor(seededRandom(seed + 8) * 255)}.${Math.floor(seededRandom(seed + 9) * 255)}`,
    details: `Action performed on entity via MDMS UAT environment`,
    company: DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed + 10) * 5)].name,
  };
});

// ─── Integration Systems ───────────────────────────────────────────────────
export const INTEGRATION_SYSTEMS: IntegrationSystem[] = [
  { id: 'INT-1', name: 'Billing / CIS System', category: 'Core', status: 'Connected', lastSync: hoursAgo(1), direction: 'Bidirectional', protocol: 'REST API / SFTP', queue: 42, errorRate: 0.3, owner: 'IT Directorate - MOE', description: 'Customer billing and account management' },
  { id: 'INT-2', name: 'ERP System', category: 'Core', status: 'Connected', lastSync: hoursAgo(6), direction: 'Bidirectional', protocol: 'SAP BAPI', queue: 8, errorRate: 0.1, owner: 'Finance Directorate', description: 'Financial and inventory integration' },
  { id: 'INT-3', name: 'GIS Platform', category: 'Spatial', status: 'Degraded', lastSync: hoursAgo(12), direction: 'Bidirectional', protocol: 'WFS/WMS', queue: 0, errorRate: 3.2, owner: 'Technical Directorate', description: 'Network asset spatial data' },
  { id: 'INT-4', name: 'Payment Gateway', category: 'Revenue', status: 'Connected', lastSync: hoursAgo(0.5), direction: 'Inbound', protocol: 'REST / TLS', queue: 180, errorRate: 0.0, owner: 'Finance Directorate', description: 'Customer payment processing' },
  { id: 'INT-5', name: 'Customer Portal', category: 'Customer', status: 'Connected', lastSync: hoursAgo(0.1), direction: 'Bidirectional', protocol: 'GraphQL API', queue: 91, errorRate: 0.5, owner: 'IT Directorate', description: 'Self-service customer interface' },
  { id: 'INT-6', name: 'Mobile Workforce', category: 'Field', status: 'Connected', lastSync: hoursAgo(2), direction: 'Bidirectional', protocol: 'REST API', queue: 24, errorRate: 0.8, owner: 'Field Operations', description: 'Field engineer mobile application' },
  { id: 'INT-7', name: 'National Data Center', category: 'Infrastructure', status: 'Connected', lastSync: hoursAgo(0.25), direction: 'Outbound', protocol: 'Replication / TLS', queue: 0, errorRate: 0.0, owner: 'Ministry ICT', description: 'Central government data repository' },
  { id: 'INT-8', name: 'SMS Gateway', category: 'Notification', status: 'Connected', lastSync: hoursAgo(0.05), direction: 'Outbound', protocol: 'SMPP', queue: 312, errorRate: 1.2, owner: 'Communications', description: 'Customer SMS notifications' },
  { id: 'INT-9', name: 'Ministry Executive Dashboard', category: 'Reporting', status: 'Maintenance', lastSync: daysAgo(1), direction: 'Outbound', protocol: 'OData', queue: 0, errorRate: 0.0, owner: 'Minister Office', description: 'Executive KPI reporting dashboard' },
];

// ─── Work Queue ────────────────────────────────────────────────────────────
const WQ_TYPES = ['VEE Exception Review', 'Billing Approval', 'Service Order Approval', 'Field Inspection', 'Tamper Investigation', 'Revenue Case Review', 'Campaign Review', 'System Alert Response'];
const WQ_STATUSES = ['Pending', 'In Progress', 'Awaiting Approval', 'Overdue'] as const;

export const WORK_QUEUE: WorkQueueItem[] = Array.from({ length: 25 }, (_, i) => {
  const seed = i * 47 + 23;
  const createdDaysAgo = Math.floor(seededRandom(seed) * 5);
  return {
    id: `WQ-${i + 1}`,
    taskNo: `TASK-2026-${String(i + 1).padStart(4, '0')}`,
    type: WQ_TYPES[Math.floor(seededRandom(seed + 1) * WQ_TYPES.length)],
    priority: seededRandom(seed + 2) < 0.15 ? 'Urgent' : seededRandom(seed + 2) < 0.4 ? 'High' : seededRandom(seed + 2) < 0.8 ? 'Normal' : 'Low',
    status: WQ_STATUSES[Math.floor(seededRandom(seed + 3) * 4)],
    assignedTo: randomIraqiName(seed + 4),
    createdAt: daysAgo(createdDaysAgo),
    dueDate: daysAgo(-Math.floor(seededRandom(seed + 5) * 5)),
    description: `Review and action required for ${WQ_TYPES[Math.floor(seededRandom(seed + 1) * WQ_TYPES.length)].toLowerCase()} item`,
    relatedEntity: 'SmartMeter',
    relatedEntityId: `IQ-MTR-2026-${String(Math.floor(seededRandom(seed + 6) * 90000) + 1000).padStart(6, '0')}`,
  };
});

// ─── Asset Registry ────────────────────────────────────────────────────────
export const ASSET_ITEMS: AssetItem[] = Array.from({ length: 30 }, (_, i) => {
  const seed = i * 59 + 17;
  const company = DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed) * 5)];
  const types = ['Smart Meter', 'Communication Module', 'Transformer', 'Feeder'] as const;
  const manufacturers = ['Sunrise Smart', 'Itron', 'ABB', 'Schneider', 'Hexing', 'Siemens'];
  const statuses = ['Active', 'Inactive', 'Faulty', 'In Warehouse'] as const;
  return {
    id: `AST-${i + 1}`,
    assetNo: `ASSET-${String(i + 1).padStart(5, '0')}`,
    type: types[Math.floor(seededRandom(seed + 1) * 4)],
    manufacturer: manufacturers[Math.floor(seededRandom(seed + 2) * manufacturers.length)],
    model: `Model-${String(Math.floor(seededRandom(seed + 3) * 900) + 100)}`,
    serialNo: `SN-${String(Math.floor(seededRandom(seed + 4) * 9000000) + 1000000)}`,
    status: statuses[Math.floor(seededRandom(seed + 5) * 4)],
    location: company.governorates[Math.floor(seededRandom(seed + 6) * company.governorates.length)],
    company: company.name,
    governorate: company.governorates[Math.floor(seededRandom(seed + 7) * company.governorates.length)],
    installedDate: new Date(Date.now() - seededRandom(seed + 8) * 86400000 * 1000).toISOString().split('T')[0],
    warrantyExpiry: new Date(Date.now() + seededRandom(seed + 9) * 86400000 * 1000).toISOString().split('T')[0],
    firmware: seededRandom(seed + 10) < 0.7 ? `v${Math.floor(seededRandom(seed + 11) * 5) + 1}.${Math.floor(seededRandom(seed + 12) * 10)}.${Math.floor(seededRandom(seed + 13) * 10)}` : undefined,
  };
});
