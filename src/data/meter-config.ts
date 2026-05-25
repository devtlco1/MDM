/** National deployment — 57 smart meters across 5 governorates */

export const GOVERNORATE_DEPLOYMENT = [
  { key: 'Baghdad', label: 'Baghdad', companyId: 'BDC', meterCount: 12 },
  { key: 'Najaf', label: 'Najaf', companyId: 'MEDC', meterCount: 12 },
  { key: 'Wasit', label: 'Wasit (Kut)', companyId: 'MDC', meterCount: 11 },
  { key: 'Nineveh', label: 'Nineveh', companyId: 'NDC', meterCount: 11 },
  { key: 'Maysan', label: 'Maysan (Amarah)', companyId: 'SDC', meterCount: 11 },
] as const;

export const TOTAL_DEPLOYED_METERS = GOVERNORATE_DEPLOYMENT.reduce((s, g) => s + g.meterCount, 0);

export type ActiveGovernorate = (typeof GOVERNORATE_DEPLOYMENT)[number]['key'];

/** One 11 kV feeder and one distribution transformer per governorate */
export const GOVERNORATE_NETWORK: Record<
  ActiveGovernorate,
  { feeder: string; transformer: string; substation: string }
> = {
  Baghdad: { feeder: 'BG-11-001', transformer: 'DT-BG-00001', substation: 'Al-Karkh PS-1' },
  Najaf:   { feeder: 'NJ-11-001', transformer: 'DT-NJ-00001', substation: 'Najaf PS-1' },
  Wasit:   { feeder: 'WS-11-001', transformer: 'DT-WS-00001', substation: 'Kut PS' },
  Nineveh: { feeder: 'MO-11-001', transformer: 'DT-MO-00001', substation: 'Mosul PS-1' },
  Maysan:  { feeder: 'MY-11-001', transformer: 'DT-MY-00001', substation: 'Amarah PS' },
};
