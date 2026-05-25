/** Hexagonal MDMS brand mark — matches login & header identity */

function hexPoints(r: number): string {
  const s = (r * 0.866).toFixed(2);
  const h = (r * 0.5).toFixed(2);
  return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
}

export function MdmsBrandMark({
  size = 30,
  className,
  label = 'Iraq National MDMS',
}: {
  size?: number;
  className?: string;
  label?: string;
}) {
  const cx = size / 2;
  const radii = [cx * 0.73, cx * 0.58, cx * 0.42, cx * 0.27, cx * 0.135];
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      fill="none"
      className={className}
      aria-label={label}
    >
      <rect width={size} height={size} rx={size * 0.23} fill="#1e3a6e" />
      <g transform={`translate(${cx},${cx})`}>
        {radii.map((r, i) => (
          <polygon
            key={r}
            points={hexPoints(r)}
            stroke="white"
            strokeWidth={size >= 48 ? 1.4 : 1.1}
            fill="none"
            opacity={0.95 - i * 0.12}
          />
        ))}
      </g>
    </svg>
  );
}
