import { DistributionCompany } from '@/types';
import { GOVERNORATE_DEPLOYMENT, TOTAL_DEPLOYED_METERS } from './meter-config';
import { getMeterPoolStats } from './meters';
import { dataAnchorMs } from './anchor';

const stats = getMeterPoolStats();

export const DISTRIBUTION_COMPANIES: DistributionCompany[] = [
  {
    id: 'BDC',
    name: 'Baghdad Distribution Company',
    shortName: 'Baghdad DC',
    governorates: ['Baghdad'],
    branches: ['Al-Karkh Branch', 'Al-Rusafa Branch'],
    totalMeters: stats.byCompany.BDC ?? 12,
    onlineMeters: stats.onlineByCompany.BDC ?? 11,
    readSuccessRate: 97.2,
    lossIndex: 16.8,
    openAlarms: stats.alarmsByCompany.BDC ?? 2,
    billingReadiness: 94.5,
    lastSync: new Date(dataAnchorMs() - 6 * 60000).toISOString(),
    color: '#3b82f6',
  },
  {
    id: 'MDC',
    name: 'Middle Distribution Company',
    shortName: 'Middle DC',
    governorates: ['Wasit'],
    branches: ['Wasit Distribution Branch (Kut)'],
    totalMeters: stats.byCompany.MDC ?? 11,
    onlineMeters: stats.onlineByCompany.MDC ?? 10,
    readSuccessRate: 96.1,
    lossIndex: 21.4,
    openAlarms: stats.alarmsByCompany.MDC ?? 2,
    billingReadiness: 92.8,
    lastSync: new Date(dataAnchorMs() - 11 * 60000).toISOString(),
    color: '#8b5cf6',
  },
  {
    id: 'MEDC',
    name: 'Middle Euphrates Distribution Company',
    shortName: 'Mid-Euphrates DC',
    governorates: ['Najaf'],
    branches: ['Najaf Distribution Branch', 'Kufa Branch'],
    totalMeters: stats.byCompany.MEDC ?? 12,
    onlineMeters: stats.onlineByCompany.MEDC ?? 11,
    readSuccessRate: 96.8,
    lossIndex: 19.6,
    openAlarms: stats.alarmsByCompany.MEDC ?? 1,
    billingReadiness: 93.6,
    lastSync: new Date(dataAnchorMs() - 9 * 60000).toISOString(),
    color: '#10b981',
  },
  {
    id: 'SDC',
    name: 'South Distribution Company',
    shortName: 'South DC',
    governorates: ['Maysan'],
    branches: ['Maysan Distribution Branch (Amarah)'],
    totalMeters: stats.byCompany.SDC ?? 11,
    onlineMeters: stats.onlineByCompany.SDC ?? 10,
    readSuccessRate: 95.4,
    lossIndex: 23.8,
    openAlarms: stats.alarmsByCompany.SDC ?? 3,
    billingReadiness: 90.2,
    lastSync: new Date(dataAnchorMs() - 14 * 60000).toISOString(),
    color: '#f59e0b',
  },
  {
    id: 'NDC',
    name: 'North Distribution Company',
    shortName: 'North DC',
    governorates: ['Nineveh'],
    branches: ['Nineveh Center Branch', 'Mosul Outskirts Branch'],
    totalMeters: stats.byCompany.NDC ?? 11,
    onlineMeters: stats.onlineByCompany.NDC ?? 10,
    readSuccessRate: 95.9,
    lossIndex: 22.1,
    openAlarms: stats.alarmsByCompany.NDC ?? 2,
    billingReadiness: 91.4,
    lastSync: new Date(dataAnchorMs() - 18 * 60000).toISOString(),
    color: '#ef4444',
  },
];

export const NATIONAL_KPIS = {
  totalMeters: TOTAL_DEPLOYED_METERS,
  onlineMeters: stats.online,
  offlineMeters: stats.offline,
  readSuccessRate: stats.readSuccessRate,
  openEvents: stats.openEvents,
  tamperCases: stats.tamperCases,
  billingReadyReads: stats.billingReady,
  readsUnderVee: stats.veePending,
  estimatedMonthlyEnergyGwh: parseFloat((stats.totalConsumptionMwh / 1000).toFixed(2)),
  estimatedRevenueExposureIqd: stats.revenueExposureIqd,
  nationalLossIndex: stats.nationalLossIndex,
};

export const COMPANY_MAP: Record<string, DistributionCompany> = Object.fromEntries(
  DISTRIBUTION_COMPANIES.map(c => [c.id, c])
);

export function getCompanyByName(name: string): DistributionCompany | undefined {
  return DISTRIBUTION_COMPANIES.find(c => c.name === name || c.shortName === name);
}

export const ALL_GOVERNORATES = GOVERNORATE_DEPLOYMENT.map(g => g.key);
export const ALL_BRANCHES = DISTRIBUTION_COMPANIES.flatMap(c => c.branches);

/** GIS / grid display labels */
export const GOVERNORATE_LABELS: Record<string, string> = Object.fromEntries(
  GOVERNORATE_DEPLOYMENT.map(g => [g.key, g.label])
);
