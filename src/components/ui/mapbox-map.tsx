'use client';
import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const GOVERNORATE_COORDS: Record<string, [number, number]> = {
  Baghdad:        [44.401, 33.341],
  Basra:          [47.783, 30.508],
  Nineveh:        [43.128, 36.340],
  Najaf:          [44.330, 31.996],
  Karbala:        [44.024, 32.616],
  Diyala:         [44.963, 33.769],
  Kirkuk:         [44.392, 35.468],
  Anbar:          [43.300, 33.427],
  Wasit:          [45.829, 32.607],
  Maysan:         [47.186, 31.840],
  'Dhi Qar':      [46.276, 31.045],
  Muthanna:       [45.288, 29.318],
  'Salah Al-Din': [43.678, 34.598],
  Babil:          [44.374, 32.459],
  Diwaniyah:      [44.921, 31.990],
};

type Status = 'Normal' | 'Warning' | 'Critical';

interface GovDataItem {
  status: Status;
  meters: number;
  online: number;
  company: string;
}

interface MapboxMapProps {
  token: string;
  theme: 'dark' | 'light';
  governorateData: Record<string, GovDataItem>;
  onGovernorateClick?: (name: string) => void;
  selectedGov?: string | null;
}

const STATUS_COLOR: Record<Status, string> = {
  Critical: '#EF4444',
  Warning:  '#FACC15',
  Normal:   '#00D4A6',
};

const DASH_SEQUENCE = [
  [0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5],
  [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 3, 1], [0.5, 3, 0.5],
];

export function MapboxMap({ token, theme, governorateData, onGovernorateClick, selectedGov }: MapboxMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<mapboxgl.Map | null>(null);
  const markerEls    = useRef<Record<string, HTMLDivElement>>({});
  const markerColors = useRef<Record<string, string>>({});
  const animFrameRef = useRef<number>(0);
  const onClickRef   = useRef(onGovernorateClick);

  useEffect(() => { onClickRef.current = onGovernorateClick; }, [onGovernorateClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: theme === 'dark'
        ? 'mapbox://styles/mapbox/dark-v11'
        : 'mapbox://styles/mapbox/light-v11',
      center: [43.8, 33.2],
      zoom: 5.3,
      attributionControl: false,
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('load', () => {
      const baghdadCoords = GOVERNORATE_COORDS['Baghdad'];

      // Animated network lines from Baghdad to all other governorates
      const lineFeatures = Object.entries(GOVERNORATE_COORDS)
        .filter(([name]) => name !== 'Baghdad' && governorateData[name])
        .map(([, coords]) => ({
          type: 'Feature' as const,
          geometry: { type: 'LineString' as const, coordinates: [baghdadCoords, coords] },
          properties: {},
        }));

      map.addSource('network-lines', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: lineFeatures },
      });

      map.addLayer({
        id: 'network-lines',
        type: 'line',
        source: 'network-lines',
        paint: {
          'line-color': 'rgba(37, 99, 235, 0.4)',
          'line-width': 1.2,
          'line-dasharray': [0, 4, 3],
        },
      });

      // Animate dasharray
      let dashStep = 0;
      function animateDash(ts: number) {
        const newStep = Math.round(ts / 80) % DASH_SEQUENCE.length;
        if (newStep !== dashStep) {
          dashStep = newStep;
          if (map.getLayer('network-lines')) {
            map.setPaintProperty('network-lines', 'line-dasharray', DASH_SEQUENCE[newStep]);
          }
        }
        animFrameRef.current = requestAnimationFrame(animateDash);
      }
      animFrameRef.current = requestAnimationFrame(animateDash);

      // Add governorate markers
      Object.entries(GOVERNORATE_COORDS).forEach(([name, [lng, lat]]) => {
        const data = governorateData[name];
        if (!data) return;

        const color = STATUS_COLOR[data.status] ?? '#94A3B8';
        const isBaghdad = name === 'Baghdad';
        const size = isBaghdad ? 20 : 14;
        markerColors.current[name] = color;

        const el = document.createElement('div');
        el.style.cssText = [
          `width:${size}px`, `height:${size}px`, 'border-radius:50%',
          `background:${color}`,
          isBaghdad ? 'border:3px solid rgba(255,255,255,0.95)' : 'border:2px solid rgba(255,255,255,0.85)',
          `box-shadow:0 0 0 ${isBaghdad ? '4' : '3'}px ${color}44`,
          'cursor:pointer',
          'transition:transform 0.15s ease, box-shadow 0.15s ease',
          isBaghdad ? 'z-index:10' : '',
        ].join(';');

        el.onmouseenter = () => { el.style.transform = 'scale(1.45)'; };
        el.onmouseleave = () => { el.style.transform = 'scale(1)'; };

        const popup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: isBaghdad ? 18 : 14,
          maxWidth: '210px',
        }).setHTML(`
          <div style="font-family:-apple-system,sans-serif;padding:4px 2px">
            <div style="font-size:12px;font-weight:700;color:#0B1220;margin-bottom:3px">
              ${name}${isBaghdad ? ' <span style="color:#2563EB">★ Hub</span>' : ''}
            </div>
            <div style="font-size:10px;color:#64748B;line-height:1.65">
              ${data.meters.toLocaleString()} meters &nbsp;·&nbsp; ${data.online}% online<br/>
              ${data.company}
            </div>
            <div style="margin-top:5px;font-size:10px;font-weight:600;color:${color}">${data.status}</div>
          </div>
        `);

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(popup)
          .addTo(map);

        el.addEventListener('mouseenter', () => { marker.getPopup()?.addTo(map); });
        el.addEventListener('mouseleave', () => { marker.getPopup()?.remove(); });
        el.addEventListener('click',      () => { onClickRef.current?.(name); });

        markerEls.current[name] = el;
      });
    });

    mapRef.current = map;
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      map.remove();
      mapRef.current = null;
      markerEls.current = {};
      markerColors.current = {};
    };
  }, [token, theme, governorateData]);

  // Update selected marker appearance when selectedGov changes
  useEffect(() => {
    Object.entries(markerEls.current).forEach(([name, el]) => {
      const color = markerColors.current[name] ?? '#94A3B8';
      if (name === selectedGov) {
        el.style.transform = 'scale(1.55)';
        el.style.boxShadow = `0 0 0 3px white, 0 0 0 6px ${color}`;
      } else {
        el.style.transform = 'scale(1)';
        el.style.boxShadow = `0 0 0 3px ${color}44`;
      }
    });
  }, [selectedGov]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ borderRadius: '0.5rem', overflow: 'hidden', minHeight: '400px' }}
    />
  );
}
