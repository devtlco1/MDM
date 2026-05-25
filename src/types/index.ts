export type CommunicationStatus = 'Online' | 'Offline' | 'Intermittent' | 'Unknown';
export type RelayStatus = 'Connected' | 'Disconnected' | 'Unknown';
export type ReadStatus = 'Success' | 'Failed' | 'Estimated' | 'Pending' | 'Missing';
export type TamperStatus = 'Clear' | 'Suspected' | 'Confirmed' | 'Under Investigation';
export type BillingStatus = 'Ready' | 'Pending VEE' | 'Estimated' | 'Rejected' | 'Exported';
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
export type RiskLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type OrderStatus = 'Draft' | 'Pending Approval' | 'Queued' | 'Sent to HES' | 'Executed' | 'Verified' | 'Failed' | 'Cancelled';
export type GatewayStatus = 'Connected' | 'Degraded' | 'Syncing' | 'Failed' | 'Maintenance';
export type ExportStatus = 'Pending' | 'In Progress' | 'Exported' | 'Failed';

export interface DistributionCompany {
  id: string;
  name: string;
  shortName: string;
  governorates: string[];
  branches: string[];
  totalMeters: number;
  onlineMeters: number;
  readSuccessRate: number;
  lossIndex: number;
  openAlarms: number;
  billingReadiness: number;
  lastSync: string;
  color: string;
}

export interface SmartMeter {
  id: string;
  meterNo: string;
  customerAccountNo: string;
  customerName: string;
  company: string;
  companyId: string;
  governorate: string;
  branch: string;
  sector: string;
  substation: string;
  feeder: string;
  transformer: string;
  servicePoint: string;
  meterType: string;
  manufacturer: string;
  communicationType: string;
  communicationStatus: CommunicationStatus;
  relayStatus: RelayStatus;
  lastReadingKwh: number;
  previousReadingKwh: number;
  monthlyConsumptionKwh: number;
  lastSeen: string;
  readStatus: ReadStatus;
  tamperStatus: TamperStatus;
  billingStatus: BillingStatus;
  riskScore: number;
  tariffClass: string;
  installDate: string;
  firmware: string;
}

export interface ReadCampaign {
  id: string;
  campaignNo: string;
  scope: string;
  readType: string;
  executionMode: string;
  status: 'Queued' | 'In Progress' | 'Completed' | 'Failed' | 'Partial';
  queued: number;
  completed: number;
  failed: number;
  retrying: number;
  total: number;
  startedAt: string;
  estimatedTimeRemaining: string;
  createdBy: string;
  company?: string;
  governorate?: string;
}

export interface VeeException {
  id: string;
  meterNo: string;
  customerAccountNo: string;
  exceptionType: string;
  severity: Severity;
  detectedAt: string;
  currentValue: number;
  expectedRange: string;
  status: 'Open' | 'Under Review' | 'Approved' | 'Rejected' | 'Estimated' | 'Edited';
  assignedTo: string;
  recommendedAction: string;
  company: string;
  governorate: string;
}

export interface BillingBatch {
  id: string;
  cycle: string;
  company: string;
  governorate: string;
  approvedReads: number;
  estimatedReads: number;
  exceptions: number;
  totalMeters: number;
  exportStatus: ExportStatus;
  billingSyncStatus: 'Pending' | 'Ready' | 'Exported' | 'Reconciled' | 'Rejected by Billing';
  generatedAt: string;
  readiness: number;
  scopeType?: 'National' | 'Company' | 'Governorate' | 'Feeder' | 'Single Meter';
  scopeLabel?: string;
  feeder?: string;
  meterNo?: string;
  totalConsumptionKwh?: number;
  totalAmountIqd?: number;
}

export interface BillingLineItem {
  meterNo: string;
  customerAccountNo: string;
  customerName: string;
  governorate: string;
  feeder: string;
  previousKwh: number;
  currentKwh: number;
  consumptionKwh: number;
  billingStatus: string;
  amountIqd: number;
}

export interface RevenueProtectionCase {
  id: string;
  caseNo: string;
  meterNo: string;
  customerAccountNo: string;
  transformer: string;
  feeder: string;
  caseType: string;
  severity: Severity;
  estimatedLossKwh: number;
  estimatedRevenueImpact: number;
  status: 'Open' | 'Under Investigation' | 'Field Assigned' | 'Resolved' | 'Closed' | 'Escalated';
  assignedTeam: string;
  openedAt: string;
  company: string;
  governorate: string;
}

export interface EnergyBalanceNode {
  id: string;
  level: 'Company' | 'Governorate' | 'Substation' | 'Feeder' | 'Transformer';
  company: string;
  governorate: string;
  substation: string;
  feeder: string;
  transformer: string;
  inputEnergyMwh: number;
  meteredEnergyMwh: number;
  technicalLossPercent: number;
  nonTechnicalLossPercent: number;
  totalLossPercent: number;
  lossEnergyMwh: number;
  riskLevel: RiskLevel;
  customerCount: number;
}

export interface ServiceOrder {
  id: string;
  orderNo: string;
  type: string;
  meterNo: string;
  customerAccountNo: string;
  customerName: string;
  reason: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  executionStatus: OrderStatus;
  currentStep: string;
  requestedBy: string;
  approvedBy: string;
  createdAt: string;
  completedAt: string;
  company: string;
  governorate: string;
  priority: 'Normal' | 'High' | 'Urgent';
}

export interface EventAlarm {
  id: string;
  eventNo: string;
  type: string;
  severity: Severity;
  meterNo: string;
  customerAccountNo: string;
  location: string;
  company: string;
  governorate: string;
  feeder: string;
  detectedAt: string;
  status: 'Active' | 'Acknowledged' | 'Resolved' | 'Closed';
  source: string;
  acknowledgedBy?: string;
}

export interface HesGateway {
  id: string;
  name: string;
  vendor: string;
  status: GatewayStatus;
  connectedMeters: number;
  lastSync: string;
  inboundReads: number;
  failedReads: number;
  averageLatency: number;
  queueDepth: number;
  apiHealth: number;
  protocol: string;
  endpoint: string;
  region: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  result: 'Success' | 'Failed' | 'Pending';
  ipAddress: string;
  details: string;
  company?: string;
}

export interface IntegrationSystem {
  id: string;
  name: string;
  category: string;
  status: 'Connected' | 'Degraded' | 'Disconnected' | 'Maintenance';
  lastSync: string;
  direction: 'Inbound' | 'Outbound' | 'Bidirectional';
  protocol: string;
  queue: number;
  errorRate: number;
  owner: string;
  description: string;
}

export interface WorkQueueItem {
  id: string;
  taskNo: string;
  type: string;
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  status: 'Pending' | 'In Progress' | 'Awaiting Approval' | 'Completed' | 'Overdue';
  assignedTo: string;
  createdAt: string;
  dueDate: string;
  description: string;
  relatedEntity: string;
  relatedEntityId: string;
}

export interface AssetItem {
  id: string;
  assetNo: string;
  type: 'Smart Meter' | 'Communication Module' | 'Transformer' | 'Feeder';
  manufacturer: string;
  model: string;
  serialNo: string;
  status: 'Active' | 'Inactive' | 'Faulty' | 'In Warehouse' | 'Decommissioned';
  location: string;
  company: string;
  governorate: string;
  installedDate: string;
  warrantyExpiry: string;
  firmware?: string;
}

export interface NationalKPIs {
  totalMeters: number;
  onlineMeters: number;
  offlineMeters: number;
  readSuccessRate: number;
  openEvents: number;
  tamperCases: number;
  billingReadyReads: number;
  readsUnderVee: number;
  estimatedMonthlyEnergyGwh: number;
  estimatedRevenueExposureIqd: number;
  nationalLossIndex: number;
}
