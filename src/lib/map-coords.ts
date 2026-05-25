import { seededRandom } from '@/lib/utils';

/** National MDMS core — Baghdad */
export const MDMS_HUB_COORD: [number, number] = [44.366, 33.368];

/**
 * Residential deployment center per governorate (city core / housing block).
 * Smart meters cluster tightly here — not on highways or ring roads.
 */
export const GOVERNORATE_COORDS: Record<string, [number, number]> = {
  Baghdad: [44.392, 33.328],   // Rusafa residential belt
  Najaf:   [44.337, 31.992],   // Najaf old city / housing
  Wasit:   [45.818, 32.512],   // Al-Kut city center
  Nineveh: [43.115, 36.335],   // Mosul — west bank neighborhoods
  Maysan:  [47.152, 31.838],   // Amarah city center
};

/** HES sits on the edge of the same residential cluster (not remote) */
export const HES_OFFSET: Record<string, [number, number]> = {
  Baghdad: [0.0024, 0.0019],
  Najaf:   [0.0021, 0.0017],
  Wasit:   [0.0022, 0.0018],
  Nineveh: [0.0023, 0.0019],
  Maysan:  [0.0021, 0.0017],
};

export function hesCoordForGovernorate(gov: string): [number, number] {
  const hub = GOVERNORATE_COORDS[gov];
  const off = HES_OFFSET[gov] ?? [0.002, 0.0016];
  if (!hub) return MDMS_HUB_COORD;
  return [hub[0] + off[0], hub[1] + off[1]];
}

/**
 * Place smart meters in one tight residential block (~350 m) — same neighborhood, linked to homes.
 */
export function clusterMeterCoords(
  center: [number, number],
  count: number,
  seed: number,
): [number, number][] {
  const spanLng = 0.0032;
  const spanLat = 0.0026;
  const cols = Math.max(2, Math.ceil(Math.sqrt(count)));

  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const rows = Math.ceil(count / cols);
    const jitterLng = (seededRandom(seed + i * 3) - 0.5) * 0.0007;
    const jitterLat = (seededRandom(seed + i * 3 + 17) - 0.5) * 0.00055;
    const normCol = cols > 1 ? col / (cols - 1) - 0.5 : 0;
    const normRow = rows > 1 ? row / (rows - 1) - 0.5 : 0;
    return [
      center[0] + normCol * spanLng + jitterLng,
      center[1] + normRow * spanLat + jitterLat,
    ] as [number, number];
  });
}
