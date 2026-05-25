/**
 * Fixed reference time for demo data — identical on server render and client hydration.
 */
export const DATA_ANCHOR_ISO = '2026-05-25T17:00:00.000Z';

export function dataAnchorNow(): Date {
  return new Date(DATA_ANCHOR_ISO);
}

export function dataAnchorMs(): number {
  return dataAnchorNow().getTime();
}
