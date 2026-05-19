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
}

const STATUS_COLOR: Record<Status, string> = {
  Critical: '#EF4444',
  Warning:  '#FACC15',
  Normal:   '#00D4A6',
};

export function MapboxMap({ token, theme, governorateData, onGovernorateClick }: MapboxMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<mapboxgl.Map | null>(null);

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
      Object.entries(GOVERNORATE_COORDS).forEach(([name, [lng, lat]]) => {
        const data = governorateData[name];
        if (!data) return;

        const color = STATUS_COLOR[data.status] ?? '#94A3B8';

        const el = document.createElement('div');
        el.style.cssText = [
          'width:14px', 'height:14px', 'border-radius:50%',
          `background:${color}`,
          'border:2px solid rgba(255,255,255,0.85)',
          `box-shadow:0 0 0 3px ${color}33`,
          'cursor:pointer',
          'transition:transform 0.15s',
        ].join(';');
        el.onmouseenter = () => { el.style.transform = 'scale(1.4)'; };
        el.onmouseleave = () => { el.style.transform = 'scale(1)'; };

        const popup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 14,
          maxWidth: '200px',
        }).setHTML(`
          <div style="font-family:-apple-system,sans-serif;padding:4px 2px">
            <div style="font-size:12px;font-weight:600;color:#0B1220;margin-bottom:3px">${name}</div>
            <div style="font-size:10px;color:#64748B;line-height:1.6">
              ${data.meters.toLocaleString()} meters &nbsp;·&nbsp; ${data.online}% online<br/>
              ${data.company}
            </div>
            <div style="margin-top:4px;font-size:10px;font-weight:600;color:${color}">${data.status}</div>
          </div>
        `);

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .setPopup(popup)
          .addTo(map);

        el.addEventListener('mouseenter', () => { marker.getPopup()?.addTo(map); });
        el.addEventListener('mouseleave', () => { marker.getPopup()?.remove(); });
        el.addEventListener('click',      () => { onGovernorateClick?.(name); });
      });
    });

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, [token, theme, governorateData, onGovernorateClick]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ borderRadius: '0.5rem', overflow: 'hidden', minHeight: '400px' }}
    />
  );
}
