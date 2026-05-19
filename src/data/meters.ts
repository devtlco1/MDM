import { SmartMeter, CommunicationStatus, RelayStatus, ReadStatus, TamperStatus, BillingStatus } from '@/types';
import { seededRandom, randomIraqiName, generateMeterNo, generateAccountNo } from '@/lib/utils';
import { DISTRIBUTION_COMPANIES } from './companies';

const METER_TYPES = ['Single Phase', 'Three Phase', 'CT Meter', 'Prepayment', 'AMI Smart'];
const MANUFACTURERS = ['Sunrise Smart', 'Itron', 'Landis+Gyr', 'Hexing', 'Elster', 'Kamstrup'];
const COMM_TYPES = ['GPRS', 'NB-IoT', 'PLC', 'RF Mesh', 'Fiber'];
const TARIFF_CLASSES = ['Residential', 'Commercial', 'Industrial', 'Government', 'Agricultural'];
const FIRMWARES = ['v4.2.1', 'v4.3.0', 'v3.8.7', 'v5.0.2', 'v4.1.9'];

interface MeterSeed {
  company: (typeof DISTRIBUTION_COMPANIES)[0];
  governorate: string;
  branch: string;
  feederPrefix: string;
  dtPrefix: string;
}

const FEEDER_CONFIGS: Record<string, { feeders: string[]; transformers: string[]; sectors: string[]; substations: string[] }> = {
  BDC: {
    substations: ['Al-Karkh PS-1', 'Al-Karkh PS-2', 'Al-Mansour PS', 'Al-Rusafa PS-1', 'Al-Kadhimiya PS', 'Al-Sadr PS'],
    feeders: ['BG-KR-11-047', 'BG-KR-11-028', 'BG-KR-11-091', 'BG-RS-11-014', 'BG-RS-11-033', 'BG-RS-11-062', 'BG-SD-11-009', 'BG-SD-11-041'],
    transformers: ['DT-BG-KR-00482', 'DT-BG-KR-00219', 'DT-BG-RS-00841', 'DT-BG-RS-00374', 'DT-BG-SD-00193', 'DT-BG-KR-00755'],
    sectors: ['Yarmouk', 'Mansour', 'Kadhimiya', 'Adamiya', 'Sadr City', 'Zafaraniya', 'Dora'],
  },
  MDC: {
    substations: ['Baquba PS-1', 'Kut PS', 'Ramadi PS-1', 'Fallujah PS', 'Diyala PS'],
    feeders: ['DY-11-022', 'DY-11-047', 'WS-11-011', 'WS-11-039', 'AN-11-018', 'AN-11-052', 'AN-11-073'],
    transformers: ['DT-DY-00311', 'DT-DY-00198', 'DT-WS-00421', 'DT-AN-00287', 'DT-AN-00094'],
    sectors: ['Baquba Center', 'Khanaqin', 'Kut Center', 'Ramadi', 'Fallujah', 'Haditha', 'Hit'],
  },
  MEDC: {
    substations: ['Najaf PS-1', 'Najaf PS-2', 'Karbala PS', 'Hilla PS', 'Diwaniyah PS'],
    feeders: ['NJ-11-014', 'NJ-11-033', 'NJ-11-058', 'KR-11-021', 'KR-11-047', 'BB-11-019', 'DW-11-028'],
    transformers: ['DT-NJ-00071', 'DT-NJ-00294', 'DT-KR-00183', 'DT-BB-00407', 'DT-DW-00219'],
    sectors: ['Najaf Center', 'Kufa', 'Old City Karbala', 'Hilla Center', 'Al-Hindiya', 'Diwaniyah Center'],
  },
  SDC: {
    substations: ['Basra PS-1', 'Basra PS-2', 'Amarah PS', 'Nasiriyah PS', 'Samawah PS'],
    feeders: ['BS-11-063', 'BS-11-041', 'BS-11-018', 'MY-11-009', 'DQ-11-034', 'DQ-11-056', 'MT-11-012'],
    transformers: ['DT-BS-00194', 'DT-BS-00387', 'DT-MY-00142', 'DT-DQ-00293', 'DT-MT-00071'],
    sectors: ['Basra Center', 'Margil', 'Al-Ashar', 'Amarah', 'Nasiriyah', 'Samawah'],
  },
  NDC: {
    substations: ['Mosul PS-1', 'Mosul PS-2', 'Kirkuk PS', 'Tikrit PS', 'Baiji PS'],
    feeders: ['MO-11-028', 'MO-11-047', 'MO-11-063', 'KRK-11-032', 'KRK-11-019', 'TK-11-014', 'TK-11-038'],
    transformers: ['DT-MO-00431', 'DT-MO-00198', 'DT-KRK-00284', 'DT-TK-00167', 'DT-TK-00093'],
    sectors: ['Mosul Left Bank', 'Mosul Right Bank', 'Kirkuk Center', 'Hawija', 'Tikrit', 'Baiji'],
  },
};

function pickSeeded<T>(arr: T[], seed: number): T {
  return arr[Math.floor(seededRandom(seed) * arr.length)];
}

function commStatus(seed: number): CommunicationStatus {
  const r = seededRandom(seed);
  if (r < 0.835) return 'Online';
  if (r < 0.87) return 'Intermittent';
  if (r < 0.95) return 'Offline';
  return 'Unknown';
}

function readStatus(comm: CommunicationStatus, seed: number): ReadStatus {
  if (comm === 'Offline') return seededRandom(seed) < 0.6 ? 'Missing' : 'Estimated';
  if (comm === 'Intermittent') return seededRandom(seed) < 0.5 ? 'Success' : 'Failed';
  if (comm === 'Unknown') return 'Pending';
  return seededRandom(seed) < 0.92 ? 'Success' : 'Failed';
}

function tamperStatus(seed: number): TamperStatus {
  const r = seededRandom(seed);
  if (r < 0.88) return 'Clear';
  if (r < 0.94) return 'Suspected';
  if (r < 0.97) return 'Confirmed';
  return 'Under Investigation';
}

function billingStatus(read: ReadStatus, tamper: TamperStatus, seed: number): BillingStatus {
  if (tamper === 'Confirmed') return 'Rejected';
  if (read === 'Success' && seededRandom(seed) < 0.88) return 'Ready';
  if (read === 'Estimated') return 'Estimated';
  if (read === 'Missing') return 'Pending VEE';
  return 'Pending VEE';
}

function lastSeen(comm: CommunicationStatus, seed: number): string {
  const now = Date.now();
  if (comm === 'Online') return new Date(now - seededRandom(seed) * 3600000).toISOString();
  if (comm === 'Intermittent') return new Date(now - seededRandom(seed) * 86400000 * 2).toISOString();
  if (comm === 'Offline') return new Date(now - seededRandom(seed) * 86400000 * 14).toISOString();
  return new Date(now - seededRandom(seed) * 86400000 * 30).toISOString();
}

function installDate(seed: number): string {
  const base = new Date('2022-01-01').getTime();
  const range = new Date('2025-12-31').getTime() - base;
  return new Date(base + seededRandom(seed) * range).toISOString().split('T')[0];
}

let meterPool: SmartMeter[] | null = null;

export function generateMeterPool(count = 500): SmartMeter[] {
  if (meterPool) return meterPool;
  const meters: SmartMeter[] = [];
  let globalIdx = 1;

  for (const company of DISTRIBUTION_COMPANIES) {
    const cfg = FEEDER_CONFIGS[company.id];
    const companyShare = Math.floor(count * (company.totalMeters / 98687));

    for (let i = 0; i < companyShare; i++) {
      const seed = globalIdx * 137 + 42;
      const gov = pickSeeded(company.governorates, seed);
      const branch = pickSeeded(company.branches, seed + 1);
      const substation = pickSeeded(cfg.substations, seed + 2);
      const feeder = pickSeeded(cfg.feeders, seed + 3);
      const transformer = pickSeeded(cfg.transformers, seed + 4);
      const sector = pickSeeded(cfg.sectors, seed + 5);
      const comm = commStatus(seed + 6);
      const relay: RelayStatus = seededRandom(seed + 7) < 0.96 ? 'Connected' : 'Disconnected';
      const read = readStatus(comm, seed + 8);
      const tamper = tamperStatus(seed + 9);
      const billing = billingStatus(read, tamper, seed + 10);
      const lastReading = Math.floor(seededRandom(seed + 11) * 90000 + 10000);
      const prevReading = lastReading - Math.floor(seededRandom(seed + 12) * 500 + 100);
      const meterType = pickSeeded(METER_TYPES, seed + 13);
      const manufacturer = pickSeeded(MANUFACTURERS, seed + 14);
      const commType = pickSeeded(COMM_TYPES, seed + 15);
      const tariff = pickSeeded(TARIFF_CLASSES, seed + 16);
      const firmware = pickSeeded(FIRMWARES, seed + 17);

      meters.push({
        id: `MTR-${String(globalIdx).padStart(6, '0')}`,
        meterNo: generateMeterNo(globalIdx),
        customerAccountNo: generateAccountNo(globalIdx),
        customerName: randomIraqiName(seed + 18),
        company: company.name,
        companyId: company.id,
        governorate: gov,
        branch,
        sector,
        substation,
        feeder,
        transformer,
        servicePoint: `SP-${String(globalIdx).padStart(7, '0')}`,
        meterType,
        manufacturer,
        communicationType: commType,
        communicationStatus: comm,
        relayStatus: relay,
        lastReadingKwh: lastReading,
        previousReadingKwh: prevReading,
        monthlyConsumptionKwh: lastReading - prevReading,
        lastSeen: lastSeen(comm, seed + 19),
        readStatus: read,
        tamperStatus: tamper,
        billingStatus: billing,
        riskScore: Math.floor(seededRandom(seed + 20) * 100),
        tariffClass: tariff,
        installDate: installDate(seed + 21),
        firmware,
      });
      globalIdx++;
    }
  }

  meterPool = meters;
  return meters;
}

export function getMetersByCompany(companyId: string): SmartMeter[] {
  return generateMeterPool().filter(m => m.companyId === companyId);
}

export function getMeterByNo(meterNo: string): SmartMeter | undefined {
  return generateMeterPool().find(m => m.meterNo === meterNo);
}

export { FEEDER_CONFIGS };
