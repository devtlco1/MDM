import { DistributionCompany } from '@/types';

export const DISTRIBUTION_COMPANIES: DistributionCompany[] = [
  {
    id: 'BDC',
    name: 'Baghdad Distribution Company',
    shortName: 'Baghdad DC',
    governorates: ['Baghdad'],
    branches: ['Al-Karkh Branch', 'Al-Rusafa Branch', 'Al-Sadr Branch'],
    totalMeters: 24815,
    onlineMeters: 23694,
    readSuccessRate: 97.1,
    lossIndex: 18.4,
    openAlarms: 312,
    billingReadiness: 94.2,
    lastSync: new Date(Date.now() - 8 * 60000).toISOString(),
    color: '#3b82f6',
  },
  {
    id: 'MDC',
    name: 'Middle Distribution Company',
    shortName: 'Middle DC',
    governorates: ['Diyala', 'Wasit', 'Anbar'],
    branches: [
      'Diyala Distribution Branch',
      'Wasit Distribution Branch',
      'East Anbar Distribution Branch',
      'Central Anbar Distribution Branch',
      'Upper Euphrates Distribution Branch',
    ],
    totalMeters: 17932,
    onlineMeters: 16847,
    readSuccessRate: 95.8,
    lossIndex: 23.1,
    openAlarms: 241,
    billingReadiness: 91.3,
    lastSync: new Date(Date.now() - 15 * 60000).toISOString(),
    color: '#8b5cf6',
  },
  {
    id: 'MEDC',
    name: 'Middle Euphrates Distribution Company',
    shortName: 'Mid-Euphrates DC',
    governorates: ['Najaf', 'Karbala', 'Babil', 'Diwaniyah'],
    branches: [
      'Najaf Distribution Branch',
      'Karbala Distribution Branch',
      'Babil Distribution Branch',
      'Diwaniyah Distribution Branch',
    ],
    totalMeters: 19406,
    onlineMeters: 18421,
    readSuccessRate: 96.2,
    lossIndex: 21.8,
    openAlarms: 287,
    billingReadiness: 92.7,
    lastSync: new Date(Date.now() - 12 * 60000).toISOString(),
    color: '#10b981',
  },
  {
    id: 'SDC',
    name: 'South Distribution Company',
    shortName: 'South DC',
    governorates: ['Basra', 'Maysan', 'Dhi Qar', 'Muthanna'],
    branches: [
      'Basra Distribution Branch',
      'Maysan Distribution Branch',
      'Dhi Qar Distribution Branch',
      'Muthanna Distribution Branch',
    ],
    totalMeters: 18604,
    onlineMeters: 17458,
    readSuccessRate: 95.4,
    lossIndex: 24.6,
    openAlarms: 298,
    billingReadiness: 90.1,
    lastSync: new Date(Date.now() - 22 * 60000).toISOString(),
    color: '#f59e0b',
  },
  {
    id: 'NDC',
    name: 'North Distribution Company',
    shortName: 'North DC',
    governorates: ['Nineveh', 'Kirkuk', 'Salah Al-Din'],
    branches: [
      'Nineveh Center Branch',
      'Nineveh Outskirts Branch',
      'Kirkuk Distribution Branch',
      'Salah Al-Din Distribution Branch',
    ],
    totalMeters: 17930,
    onlineMeters: 16522,
    readSuccessRate: 94.8,
    lossIndex: 22.3,
    openAlarms: 146,
    billingReadiness: 89.6,
    lastSync: new Date(Date.now() - 31 * 60000).toISOString(),
    color: '#ef4444',
  },
];

export const NATIONAL_KPIS = {
  totalMeters: 98687,
  onlineMeters: 93842,
  offlineMeters: 4845,
  readSuccessRate: 96.4,
  openEvents: 1284,
  tamperCases: 376,
  billingReadyReads: 82430,
  readsUnderVee: 7912,
  estimatedMonthlyEnergyGwh: 148.7,
  estimatedRevenueExposureIqd: 4_820_000_000,
  nationalLossIndex: 21.7,
};

export const COMPANY_MAP: Record<string, DistributionCompany> = Object.fromEntries(
  DISTRIBUTION_COMPANIES.map(c => [c.id, c])
);

export function getCompanyByName(name: string): DistributionCompany | undefined {
  return DISTRIBUTION_COMPANIES.find(c => c.name === name || c.shortName === name);
}

export const ALL_GOVERNORATES = DISTRIBUTION_COMPANIES.flatMap(c => c.governorates);
export const ALL_BRANCHES = DISTRIBUTION_COMPANIES.flatMap(c => c.branches);
