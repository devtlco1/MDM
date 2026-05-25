import { SmartMeter, CommunicationStatus, RelayStatus, ReadStatus, TamperStatus, BillingStatus } from '@/types';
import { seededRandom, randomIraqiName, generateAccountNo } from '@/lib/utils';
import { GOVERNORATE_DEPLOYMENT, GOVERNORATE_NETWORK } from './meter-config';
import { meterInstallDate, meterInstallTimestamp, systemNow } from './timeline';

const COMPANY_INFO: Record<string, { name: string; id: string; branch: string }> = {
  BDC: { name: 'Baghdad Distribution Company', id: 'BDC', branch: 'Al-Karkh Branch' },
  MDC: { name: 'Middle Distribution Company', id: 'MDC', branch: 'Wasit Distribution Branch (Kut)' },
  MEDC: { name: 'Middle Euphrates Distribution Company', id: 'MEDC', branch: 'Najaf Distribution Branch' },
  SDC: { name: 'South Distribution Company', id: 'SDC', branch: 'Maysan Distribution Branch (Amarah)' },
  NDC: { name: 'North Distribution Company', id: 'NDC', branch: 'Nineveh Center Branch' },
};

const METER_TYPES = ['Single Phase', 'Three Phase', 'CT Meter'];
const MANUFACTURERS = ['Sunrise Smart'];
const COMM_TYPES = ['GPRS / 4G'];
const TARIFF_CLASSES = ['Residential', 'Commercial', 'Industrial', 'Government'];
const FIRMWARES = ['v4.2.1', 'v4.3.0', 'v5.0.2'];

function buildFeederConfigs(): Record<string, { feeders: string[]; transformers: string[]; sectors: string[]; substations: string[] }> {
  const sectorsByCompany: Record<string, string[]> = {
    BDC: ['Yarmouk', 'Mansour', 'Kadhimiya'],
    MDC: ['Kut Center', 'Al-Hay', 'Numaniyah'],
    MEDC: ['Najaf Center', 'Kufa', 'Hanana'],
    SDC: ['Amarah Center', 'Ali Al-Gharbi', 'Maimona'],
    NDC: ['Mosul Left Bank', 'Mosul Right Bank', 'Tal Afar'],
  };
  const out: Record<string, { feeders: string[]; transformers: string[]; sectors: string[]; substations: string[] }> = {};
  for (const deploy of GOVERNORATE_DEPLOYMENT) {
    const net = GOVERNORATE_NETWORK[deploy.key];
    out[deploy.companyId] = {
      substations: [net.substation],
      feeders: [net.feeder],
      transformers: [net.transformer],
      sectors: sectorsByCompany[deploy.companyId] ?? ['Residential'],
    };
  }
  return out;
}

const FEEDER_CONFIGS = buildFeederConfigs();

/** 12-digit serial e.g. 202655483637 */
export function generateMeterSerial(index: number): string {
  return `2026${String(55483637 + (index - 1) * 17391).padStart(8, '0')}`;
}

function pickSeeded<T>(arr: T[], seed: number): T {
  return arr[Math.floor(seededRandom(seed) * arr.length)];
}

function commStatus(seed: number): CommunicationStatus {
  const r = seededRandom(seed);
  if (r < 0.88) return 'Online';
  if (r < 0.94) return 'Intermittent';
  return 'Offline';
}

function readStatus(comm: CommunicationStatus, seed: number): ReadStatus {
  if (comm === 'Offline') return seededRandom(seed) < 0.55 ? 'Missing' : 'Estimated';
  if (comm === 'Intermittent') return seededRandom(seed) < 0.55 ? 'Success' : 'Failed';
  return seededRandom(seed) < 0.93 ? 'Success' : 'Failed';
}

function tamperStatus(seed: number): TamperStatus {
  const r = seededRandom(seed);
  if (r < 0.92) return 'Clear';
  if (r < 0.97) return 'Suspected';
  return 'Confirmed';
}

function billingStatus(read: ReadStatus, tamper: TamperStatus, seed: number): BillingStatus {
  if (tamper === 'Confirmed') return 'Rejected';
  if (read === 'Success' && seededRandom(seed) < 0.9) return 'Ready';
  if (read === 'Estimated') return 'Estimated';
  return 'Pending VEE';
}

function lastSeen(comm: CommunicationStatus, seed: number): string {
  const now = systemNow().getTime();
  if (comm === 'Online') return new Date(now - seededRandom(seed) * 3600000 * 4).toISOString();
  if (comm === 'Intermittent') return new Date(now - seededRandom(seed) * 86400000 * 3).toISOString();
  return new Date(now - seededRandom(seed) * 86400000 * 12).toISOString();
}

function meterReadings(seed: number) {
  const installed = meterInstallTimestamp(seed);
  const monthsActive = Math.max(1, Math.min(3, Math.ceil((systemNow().getTime() - installed) / (30 * 86400000))));
  const monthlyAvg = Math.floor(seededRandom(seed + 11) * 380 + 90);
  const lastReading = monthlyAvg * monthsActive + Math.floor(seededRandom(seed + 12) * 150);
  const monthlyConsumption = monthlyAvg + Math.floor(seededRandom(seed + 13) * 40);
  return {
    lastReadingKwh: lastReading,
    previousReadingKwh: Math.max(0, lastReading - monthlyConsumption),
    monthlyConsumptionKwh: monthlyConsumption,
  };
}

function buildMeterPool(): SmartMeter[] {
  const meters: SmartMeter[] = [];
  let globalIdx = 1;

  for (const deploy of GOVERNORATE_DEPLOYMENT) {
    const company = COMPANY_INFO[deploy.companyId];
    const cfg = FEEDER_CONFIGS[deploy.companyId];

    for (let i = 0; i < deploy.meterCount; i++) {
      const seed = globalIdx * 137 + deploy.key.length * 17;
      const comm = commStatus(seed + 6);
      const relay: RelayStatus = seededRandom(seed + 7) < 0.94 ? 'Connected' : 'Disconnected';
      const read = readStatus(comm, seed + 8);
      const tamper = tamperStatus(seed + 9);
      const billing = billingStatus(read, tamper, seed + 10);
      const readings = meterReadings(seed);
      const serial = generateMeterSerial(globalIdx);

      meters.push({
        id: `MTR-${String(globalIdx).padStart(4, '0')}`,
        meterNo: serial,
        customerAccountNo: generateAccountNo(globalIdx),
        customerName: randomIraqiName(seed + 18),
        company: company.name,
        companyId: company.id,
        governorate: deploy.key,
        branch: company.branch,
        sector: pickSeeded(cfg.sectors, seed + 5),
        substation: cfg.substations[0],
        feeder: cfg.feeders[0],
        transformer: cfg.transformers[0],
        servicePoint: `SP-${String(globalIdx).padStart(6, '0')}`,
        meterType: pickSeeded(METER_TYPES, seed + 13),
        manufacturer: 'Sunrise Smart',
        communicationType: pickSeeded(COMM_TYPES, seed + 15),
        communicationStatus: comm,
        relayStatus: relay,
        lastReadingKwh: readings.lastReadingKwh,
        previousReadingKwh: readings.previousReadingKwh,
        monthlyConsumptionKwh: readings.monthlyConsumptionKwh,
        lastSeen: lastSeen(comm, seed + 19),
        readStatus: read,
        tamperStatus: tamper,
        billingStatus: billing,
        riskScore: Math.floor(seededRandom(seed + 20) * 100),
        tariffClass: pickSeeded(TARIFF_CLASSES, seed + 16),
        installDate: meterInstallDate(seed),
        firmware: pickSeeded(FIRMWARES, seed + 17),
      });
      globalIdx++;
    }
  }

  return meters;
}

const METER_POOL = buildMeterPool();

export function getMeterPoolStats() {
  const byCompany: Record<string, number> = {};
  const onlineByCompany: Record<string, number> = {};
  const alarmsByCompany: Record<string, number> = {};

  let online = 0;
  let tamperCases = 0;
  let billingReady = 0;
  let veePending = 0;
  let totalConsumptionMwh = 0;

  METER_POOL.forEach(m => {
    byCompany[m.companyId] = (byCompany[m.companyId] ?? 0) + 1;
    if (m.communicationStatus === 'Online') {
      online++;
      onlineByCompany[m.companyId] = (onlineByCompany[m.companyId] ?? 0) + 1;
    }
    if (m.tamperStatus !== 'Clear') tamperCases++;
    if (m.billingStatus === 'Ready') billingReady++;
    if (m.billingStatus === 'Pending VEE' || m.readStatus === 'Missing') veePending++;
    totalConsumptionMwh += m.monthlyConsumptionKwh / 1000;
    if (m.tamperStatus === 'Suspected' || m.tamperStatus === 'Confirmed') {
      alarmsByCompany[m.companyId] = (alarmsByCompany[m.companyId] ?? 0) + 1;
    }
  });

  const successReads = METER_POOL.filter(m => m.readStatus === 'Success').length;

  return {
    total: METER_POOL.length,
    online,
    offline: METER_POOL.length - online,
    readSuccessRate: parseFloat(((successReads / METER_POOL.length) * 100).toFixed(1)),
    tamperCases,
    billingReady,
    veePending,
    openEvents: Math.max(4, tamperCases + 3),
    totalConsumptionMwh,
    revenueExposureIqd: 4_500_000,
    nationalLossIndex: 20.4,
    byCompany,
    onlineByCompany,
    alarmsByCompany,
  };
}

export function generateMeterPool(): SmartMeter[] {
  return METER_POOL;
}

export function getMetersByCompany(companyId: string): SmartMeter[] {
  return METER_POOL.filter(m => m.companyId === companyId);
}

export function getMetersByGovernorate(governorate: string): SmartMeter[] {
  return METER_POOL.filter(m => m.governorate === governorate);
}

export function getMeterByNo(meterNo: string): SmartMeter | undefined {
  return METER_POOL.find(m => m.meterNo === meterNo);
}

export function getMeterById(id: string): SmartMeter | undefined {
  return METER_POOL.find(m => m.id === id);
}

export { FEEDER_CONFIGS, METER_POOL };
