/** Iraq National MDMS — shared hex brand mark (#1e3a6e) */

function hexPoints(r: number): string {
  const s = (r * 0.866).toFixed(2);
  const h = (r * 0.5).toFixed(2);
  return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
}

/** Inline SVG for HTML exports and report generator */
export function mdmsLogoSvg(size = 40): string {
  const cx = size / 2;
  const radii = [cx * 0.73, cx * 0.58, cx * 0.42, cx * 0.27, cx * 0.135];
  const rx = (size * 0.2).toFixed(1);
  const rings = radii
    .map((r, i) => {
      const opacity = (0.95 - i * 0.12).toFixed(2);
      return `<polygon points="${hexPoints(r)}" stroke="white" stroke-width="1.2" fill="none" opacity="${opacity}"/>`;
    })
    .join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="${size}" height="${size}" rx="${rx}" fill="#1e3a6e"/><g transform="translate(${cx},${cx})">${rings}</g></svg>`;
}

export const BRAND = {
  name: 'Iraq National MDMS',
  subtitle: 'Ministry of Electricity — Republic of Iraq',
  primary: '#1e3a6e',
} as const;
