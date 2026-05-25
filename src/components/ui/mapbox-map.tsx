'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { GOVERNORATE_COORDS, MDMS_HUB_COORD, hesCoordForGovernorate } from '@/lib/map-coords';
import type { RelayStatus } from '@/types';

type Status = 'Normal' | 'Warning' | 'Critical';

interface GovDataItem {
  status: Status;
  meters: number;
  online: number;
  company: string;
}

export interface MapMeterPoint {
  id: string;
  meterNo: string;
  governorate: string;
  lng: number;
  lat: number;
  relayStatus: RelayStatus;
  communicationStatus: string;
  customerName: string;
}

interface MapboxMapProps {
  token: string;
  theme: 'dark' | 'light';
  governorateData: Record<string, GovDataItem>;
  meterPoints?: MapMeterPoint[];
  onGovernorateClick?: (name: string) => void;
  onMeterClick?: (meter: MapMeterPoint) => void;
  selectedGov?: string | null;
}

const STATUS_COLOR: Record<Status, string> = {
  Critical: '#EF4444',
  Warning:  '#FACC15',
  Normal:   '#00D4A6',
};

const RELAY_COLOR: Record<string, string> = {
  Connected: '#10B981',
  Disconnected: '#EF4444',
  Unknown: '#94A3B8',
};

/** Slow-connection feel — visible flow, not frantic */
const DASH_INTERVAL_MS = 340;
const DASH_STEPS: number[][] = [
  [0, 5, 4],
  [1, 5, 3],
  [2, 5, 2],
  [3, 5, 1],
  [4, 5, 0],
  [0, 1, 5, 4],
];

function hesCoord(gov: string): [number, number] {
  return hesCoordForGovernorate(gov);
}

function buildNetworkFeatures(points: MapMeterPoint[]) {
  const backbone: GeoJSON.Feature[] = [];
  const access: GeoJSON.Feature[] = [];

  Object.keys(GOVERNORATE_COORDS).forEach(gov => {
    const hes = hesCoord(gov);
    backbone.push({
      type: 'Feature',
      properties: { tier: 'backbone', gov },
      geometry: { type: 'LineString', coordinates: [MDMS_HUB_COORD, hes] },
    });
  });

  points.forEach(m => {
    const hes = hesCoord(m.governorate);
    access.push({
      type: 'Feature',
      properties: { tier: 'access', gov: m.governorate },
      geometry: { type: 'LineString', coordinates: [[m.lng, m.lat], hes] },
    });
  });

  return { backbone, access };
}

type TooltipData =
  | { kind: 'gov'; name: string; data: GovDataItem; x: number; y: number }
  | { kind: 'meter'; meter: MapMeterPoint; x: number; y: number }
  | { kind: 'mdms'; x: number; y: number }
  | { kind: 'hes'; gov: string; x: number; y: number };

export function MapboxMap({
  token,
  theme,
  governorateData,
  meterPoints = [],
  onGovernorateClick,
  onMeterClick,
  selectedGov,
}: MapboxMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerEls = useRef<Record<string, HTMLDivElement>>({});
  const infraMarkers = useRef<mapboxgl.Marker[]>([]);
  const markerColors = useRef<Record<string, string>>({});
  const animFrameRef = useRef<number>(0);
  const dashStepRef = useRef(0);
  const dashLastTickRef = useRef(0);
  const onGovClickRef = useRef(onGovernorateClick);
  const onMeterClickRef = useRef(onMeterClick);
  const meterPointsRef = useRef(meterPoints);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  useEffect(() => { onGovClickRef.current = onGovernorateClick; }, [onGovernorateClick]);
  useEffect(() => { onMeterClickRef.current = onMeterClick; }, [onMeterClick]);
  useEffect(() => { meterPointsRef.current = meterPoints; }, [meterPoints]);

  const projectPoint = useCallback((lng: number, lat: number) => {
    const map = mapRef.current;
    if (!map) return null;
    const p = map.project([lng, lat]);
    return { x: p.x, y: p.y };
  }, []);

  const updateMeterSource = useCallback((map: mapboxgl.Map, points: MapMeterPoint[]) => {
    const features = points.map(m => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [m.lng, m.lat] },
      properties: {
        id: m.id,
        meterNo: m.meterNo,
        governorate: m.governorate,
        relayStatus: m.relayStatus,
        communicationStatus: m.communicationStatus,
        customerName: m.customerName,
        color: RELAY_COLOR[m.relayStatus] ?? '#94A3B8',
      },
    }));

    const src = map.getSource('meter-points') as mapboxgl.GeoJSONSource | undefined;
    if (src) src.setData({ type: 'FeatureCollection', features });

    const { backbone, access } = buildNetworkFeatures(points);
    const bb = map.getSource('network-backbone') as mapboxgl.GeoJSONSource | undefined;
    const ac = map.getSource('network-access') as mapboxgl.GeoJSONSource | undefined;
    if (bb) bb.setData({ type: 'FeatureCollection', features: backbone });
    if (ac) ac.setData({ type: 'FeatureCollection', features: access });
  }, []);

  const startDashAnimation = useCallback((map: mapboxgl.Map) => {
    dashLastTickRef.current = 0;
    const tick = (timestamp: number) => {
      if (!dashLastTickRef.current || timestamp - dashLastTickRef.current >= DASH_INTERVAL_MS) {
        dashLastTickRef.current = timestamp;
        dashStepRef.current = (dashStepRef.current + 1) % DASH_STEPS.length;
        const dash = DASH_STEPS[dashStepRef.current];
        ['network-backbone-layer', 'network-access-layer'].forEach(id => {
          if (map.getLayer(id)) map.setPaintProperty(id, 'line-dasharray', dash);
        });
      }
      animFrameRef.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(tick);
  }, []);

  const addInfraMarker = useCallback((
    map: mapboxgl.Map,
    lng: number,
    lat: number,
    opts: { label: string; sub: string; bg: string; size: number; pulse?: boolean },
    onHover: (show: boolean) => void,
  ) => {
    const el = document.createElement('div');
    el.style.cssText = [
      `width:${opts.size}px`, `height:${opts.size}px`, 'border-radius:50%',
      `background:${opts.bg}`,
      'border:2px solid rgba(255,255,255,0.9)',
      opts.pulse ? `box-shadow:0 0 0 4px ${opts.bg}55, 0 0 12px ${opts.bg}88` : `box-shadow:0 0 8px ${opts.bg}66`,
      'cursor:pointer',
    ].join(';');
    if (opts.pulse) el.classList.add('mdms-mdms-pulse');

    el.addEventListener('mouseenter', () => onHover(true));
    el.addEventListener('mouseleave', () => onHover(false));

    const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
      .setLngLat([lng, lat])
      .addTo(map);
    infraMarkers.current.push(marker);
    return marker;
  }, []);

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

    mapRef.current = map;

    map.on('load', () => {
      const initialPoints = meterPointsRef.current;
      const { backbone, access } = buildNetworkFeatures(initialPoints);

      map.addSource('network-backbone', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: backbone },
      });
      map.addSource('network-access', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: access },
      });

      map.addLayer({
        id: 'network-backbone-layer',
        type: 'line',
        source: 'network-backbone',
        paint: {
          'line-color': '#60a5fa',
          'line-width': 2,
          'line-opacity': 0.55,
          'line-dasharray': [0, 5, 4],
        },
      });
      map.addLayer({
        id: 'network-access-layer',
        type: 'line',
        source: 'network-access',
        paint: {
          'line-color': '#34d399',
          'line-width': 1,
          'line-opacity': 0.32,
          'line-dasharray': [0, 5, 4],
        },
      });

      map.addSource('meter-points', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'meter-points',
        type: 'circle',
        source: 'meter-points',
        minzoom: 5.8,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 4, 8, 6, 10, 7],
          'circle-color': ['get', 'color'],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': 'rgba(255,255,255,0.9)',
          'circle-opacity': 0.92,
        },
      });

      updateMeterSource(map, initialPoints);
      startDashAnimation(map);

      map.on('mouseenter', 'meter-points', (e) => {
        map.getCanvas().style.cursor = 'pointer';
        const f = e.features?.[0];
        if (!f?.geometry || f.geometry.type !== 'Point') return;
        const [lng, lat] = f.geometry.coordinates as [number, number];
        const pos = projectPoint(lng, lat);
        if (!pos) return;
        const meter = meterPointsRef.current.find(m => m.id === f.properties?.id);
        if (meter) setTooltip({ kind: 'meter', meter, x: pos.x, y: pos.y });
      });

      map.on('mousemove', 'meter-points', (e) => {
        const f = e.features?.[0];
        if (!f?.geometry || f.geometry.type !== 'Point') return;
        const [lng, lat] = f.geometry.coordinates as [number, number];
        const pos = projectPoint(lng, lat);
        if (!pos) return;
        const meter = meterPointsRef.current.find(m => m.id === f.properties?.id);
        if (meter) setTooltip(prev => (
          prev?.kind === 'meter' && prev.meter.id === meter.id
            ? { ...prev, x: pos.x, y: pos.y }
            : { kind: 'meter', meter, x: pos.x, y: pos.y }
        ));
      });

      map.on('mouseleave', 'meter-points', () => {
        map.getCanvas().style.cursor = '';
        setTooltip(prev => (prev?.kind === 'meter' ? null : prev));
      });

      map.on('click', 'meter-points', (e) => {
        const f = e.features?.[0];
        const meter = meterPointsRef.current.find(m => m.id === f?.properties?.id);
        if (meter) onMeterClickRef.current?.(meter);
      });

      // MDMS national hub — Baghdad
      addInfraMarker(map, MDMS_HUB_COORD[0], MDMS_HUB_COORD[1], {
        label: 'MDMS', sub: 'National Core', bg: '#6366f1', size: 22, pulse: true,
      }, show => {
        const pos = projectPoint(MDMS_HUB_COORD[0], MDMS_HUB_COORD[1]);
        if (show && pos) setTooltip({ kind: 'mdms', x: pos.x, y: pos.y });
        else setTooltip(prev => (prev?.kind === 'mdms' ? null : prev));
      });

      // HES per governorate
      Object.keys(GOVERNORATE_COORDS).forEach(gov => {
        const [hlng, hlat] = hesCoord(gov);
        addInfraMarker(map, hlng, hlat, {
          label: 'HES', sub: gov, bg: '#f59e0b', size: 14,
        }, show => {
          const pos = projectPoint(hlng, hlat);
          if (show && pos) setTooltip({ kind: 'hes', gov, x: pos.x, y: pos.y });
          else setTooltip(prev => (prev?.kind === 'hes' && prev.gov === gov ? null : prev));
        });
      });

      // Governorate hub markers
      Object.entries(GOVERNORATE_COORDS).forEach(([name, [lng, lat]]) => {
        const data = governorateData[name];
        if (!data) return;

        const color = STATUS_COLOR[data.status] ?? '#94A3B8';
        const isBaghdad = name === 'Baghdad';
        const size = isBaghdad ? 18 : 12;
        markerColors.current[name] = color;

        const el = document.createElement('div');
        el.className = 'mdms-gov-marker';
        el.style.cssText = [
          `width:${size}px`, `height:${size}px`, 'border-radius:50%',
          `background:${color}`,
          isBaghdad ? 'border:3px solid rgba(255,255,255,0.95)' : 'border:2px solid rgba(255,255,255,0.85)',
          `box-shadow:0 0 0 ${isBaghdad ? '4' : '3'}px ${color}44`,
          'cursor:pointer',
          'transition:transform 0.15s ease, box-shadow 0.15s ease',
        ].join(';');

        const showGovTooltip = () => {
          const pos = projectPoint(lng, lat);
          if (pos) {
            el.style.transform = 'scale(1.35)';
            setTooltip({ kind: 'gov', name, data, x: pos.x, y: pos.y });
          }
        };

        const hideGovTooltip = () => {
          if (name !== selectedGov) {
            el.style.transform = 'scale(1)';
            el.style.boxShadow = `0 0 0 3px ${color}44`;
          }
          setTooltip(prev => (prev?.kind === 'gov' && prev.name === name ? null : prev));
        };

        el.addEventListener('mouseenter', showGovTooltip);
        el.addEventListener('mouseleave', hideGovTooltip);
        el.addEventListener('click', () => onGovClickRef.current?.(name));

        new mapboxgl.Marker({ element: el, anchor: 'center' })
          .setLngLat([lng, lat])
          .addTo(map);

        markerEls.current[name] = el;
      });
    });

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      infraMarkers.current.forEach(m => m.remove());
      infraMarkers.current = [];
      map.remove();
      mapRef.current = null;
      markerEls.current = {};
      markerColors.current = {};
      setTooltip(null);
    };
  }, [token, theme, governorateData, updateMeterSource, projectPoint, startDashAnimation, addInfraMarker]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getSource('meter-points')) updateMeterSource(map, meterPoints);
  }, [meterPoints, updateMeterSource]);

  useEffect(() => {
    Object.entries(markerEls.current).forEach(([name, el]) => {
      const color = markerColors.current[name] ?? '#94A3B8';
      if (name === selectedGov) {
        el.style.transform = 'scale(1.45)';
        el.style.boxShadow = `0 0 0 3px white, 0 0 0 6px ${color}`;
        el.style.zIndex = '5';
      } else {
        el.style.transform = 'scale(1)';
        el.style.boxShadow = `0 0 0 3px ${color}44`;
        el.style.zIndex = '3';
      }
    });
  }, [selectedGov]);

  return (
    <div ref={wrapperRef} className="relative w-full h-full mdms-map-wrapper">
      <div
        ref={containerRef}
        className="w-full h-full"
        style={{ borderRadius: '0.5rem', overflow: 'hidden', minHeight: '400px' }}
      />
      {tooltip && (
        <div
          className="mdms-map-tooltip pointer-events-none"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, calc(-100% - 14px))',
          }}
        >
          {tooltip.kind === 'gov' && (
            <>
              <div className="text-xs font-bold text-slate-900">
                {tooltip.name}
                {tooltip.name === 'Baghdad' && <span className="text-blue-600 ml-1">★ Hub</span>}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                {tooltip.data.meters.toLocaleString()} meters · {tooltip.data.online}% online
                <br />
                {tooltip.data.company}
              </div>
              <div className="text-[10px] font-semibold mt-1" style={{ color: STATUS_COLOR[tooltip.data.status] }}>
                {tooltip.data.status}
              </div>
            </>
          )}
          {tooltip.kind === 'meter' && (
            <>
              <div className="text-xs font-bold text-slate-900 font-mono">{tooltip.meter.meterNo}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{tooltip.meter.customerName}</div>
              <div className="text-[10px] text-slate-500">{tooltip.meter.governorate}</div>
              <div className="flex items-center gap-2 mt-1.5">
                <span
                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                  style={{
                    color: RELAY_COLOR[tooltip.meter.relayStatus],
                    background: `${RELAY_COLOR[tooltip.meter.relayStatus]}18`,
                  }}
                >
                  Relay: {tooltip.meter.relayStatus}
                </span>
                <span className="text-[10px] text-slate-500">{tooltip.meter.communicationStatus}</span>
              </div>
            </>
          )}
          {tooltip.kind === 'mdms' && (
            <>
              <div className="text-xs font-bold text-indigo-700">Iraq National MDMS</div>
              <div className="text-[10px] text-slate-500 mt-0.5">National core · Baghdad</div>
              <div className="text-[10px] text-indigo-600 font-semibold mt-1">Connected to all regional HES nodes</div>
            </>
          )}
          {tooltip.kind === 'hes' && (
            <>
              <div className="text-xs font-bold text-amber-700">Sunrise HES — {tooltip.gov}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Regional head-end · DLMS/COSEM</div>
              <div className="text-[10px] text-emerald-600 font-semibold mt-1">Meters ↔ HES ↔ MDMS</div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
