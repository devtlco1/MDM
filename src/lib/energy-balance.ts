import { METER_POOL } from '@/data/meters';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import type { EnergyBalanceNode, RiskLevel, SmartMeter } from '@/types';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function lossIndexForCompany(companyName: string): number {
  return DISTRIBUTION_COMPANIES.find(c => c.name === companyName)?.lossIndex ?? 20;
}

function riskFromLoss(totalLoss: number): RiskLevel {
  if (totalLoss > 30) return 'Critical';
  if (totalLoss > 22) return 'High';
  if (totalLoss > 16) return 'Medium';
  return 'Low';
}

function nodeFromMeters(
  meters: SmartMeter[],
  level: EnergyBalanceNode['level'],
  id: string,
  labels: Pick<EnergyBalanceNode, 'company' | 'governorate' | 'substation' | 'feeder' | 'transformer'>,
): EnergyBalanceNode {
  const meteredKwh = meters.reduce((s, m) => s + m.monthlyConsumptionKwh, 0);
  const meteredMwh = round1(meteredKwh / 1000);
  const totalLoss = lossIndexForCompany(meters[0]?.company ?? labels.company);
  const techLoss = round1(totalLoss * 0.35);
  const ntlLoss = round1(totalLoss * 0.65);
  const inputMwh = meteredMwh > 0 ? round1(meteredMwh / (1 - totalLoss / 100)) : 0;
  const lossEnergyMwh = round1(Math.max(0, inputMwh - meteredMwh));

  return {
    id,
    level,
    ...labels,
    inputEnergyMwh: inputMwh,
    meteredEnergyMwh: meteredMwh,
    technicalLossPercent: techLoss,
    nonTechnicalLossPercent: ntlLoss,
    totalLossPercent: totalLoss,
    lossEnergyMwh,
    riskLevel: riskFromLoss(totalLoss),
    customerCount: meters.length,
  };
}

/** Energy balance derived from the deployed smart meter pool (57 meters). */
export function buildEnergyBalanceByLevel(level: EnergyBalanceNode['level']): EnergyBalanceNode[] {
  switch (level) {
    case 'Company':
      return DISTRIBUTION_COMPANIES.map(c => {
        const meters = METER_POOL.filter(m => m.companyId === c.id);
        return nodeFromMeters(meters, 'Company', `EB-${c.id}`, {
          company: c.name,
          governorate: c.governorates[0],
          substation: '',
          feeder: '',
          transformer: '',
        });
      });

    case 'Governorate': {
      const governorates = [...new Set(METER_POOL.map(m => m.governorate))];
      return governorates.map(gov => {
        const meters = METER_POOL.filter(m => m.governorate === gov);
        const ref = meters[0];
        return nodeFromMeters(meters, 'Governorate', `EB-GOV-${gov}`, {
          company: ref.company,
          governorate: gov,
          substation: '',
          feeder: '',
          transformer: '',
        });
      });
    }

    case 'Substation': {
      const substations = [...new Set(METER_POOL.map(m => m.substation))];
      return substations.map(sub => {
        const meters = METER_POOL.filter(m => m.substation === sub);
        const ref = meters[0];
        return nodeFromMeters(meters, 'Substation', `EB-SS-${sub}`, {
          company: ref.company,
          governorate: ref.governorate,
          substation: sub,
          feeder: '',
          transformer: '',
        });
      });
    }

    case 'Feeder': {
      const feeders = [...new Set(METER_POOL.map(m => m.feeder))];
      return feeders.map(fd => {
        const meters = METER_POOL.filter(m => m.feeder === fd);
        const ref = meters[0];
        return nodeFromMeters(meters, 'Feeder', `EB-FD-${fd}`, {
          company: ref.company,
          governorate: ref.governorate,
          substation: ref.substation,
          feeder: fd,
          transformer: '',
        });
      });
    }

    case 'Transformer': {
      const transformers = [...new Set(METER_POOL.map(m => m.transformer))];
      return transformers.map(tx => {
        const meters = METER_POOL.filter(m => m.transformer === tx);
        const ref = meters[0];
        return nodeFromMeters(meters, 'Transformer', `EB-TX-${tx}`, {
          company: ref.company,
          governorate: ref.governorate,
          substation: ref.substation,
          feeder: ref.feeder,
          transformer: tx,
        });
      });
    }
  }
}

/** Company-level nodes for national KPIs and reports (no double-counting). */
export const ENERGY_BALANCE_COMPANY_NODES = buildEnergyBalanceByLevel('Company');
