'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Map, Building2, Zap, AlertTriangle, X, ChevronRight, Layers, MapPin } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { DISTRIBUTION_COMPANIES, NATIONAL_KPIS } from '@/data/companies';
import { EVENTS_ALARMS } from '@/data';
import { formatNumber, formatPercent } from '@/lib/utils';
import { useTheme } from '@/components/ui/theme-provider';

const MapboxMap = dynamic(
  () => import('@/components/ui/mapbox-map').then(m => ({ default: m.MapboxMap })),
  { ssr: false, loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-800/40 rounded-lg">
      <div className="text-xs text-slate-500">Loading map…</div>
    </div>
  )}
);

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

const GOVERNORATE_DATA: Record<string, {
  company: string; shortCompany: string; meters: number; online: number; lossIndex: number;
  region: string; status: 'Normal' | 'Warning' | 'Critical';
  substations: number; feeders: number; transformers: number;
}> = {
  Baghdad:        { company: 'Baghdad Distribution Company',          shortCompany: 'Baghdad DC',       meters: 24815, online: 95.6, lossIndex: 18.4, region: 'Baghdad',       status: 'Normal',   substations: 12, feeders: 84, transformers: 1240 },
  Diyala:         { company: 'Middle Distribution Company',           shortCompany: 'Middle DC',         meters: 6200,  online: 93.2, lossIndex: 24.1, region: 'Middle',        status: 'Warning',  substations: 5,  feeders: 32, transformers: 480  },
  Wasit:          { company: 'Middle Distribution Company',           shortCompany: 'Middle DC',         meters: 5900,  online: 94.1, lossIndex: 22.8, region: 'Middle',        status: 'Warning',  substations: 4,  feeders: 28, transformers: 420  },
  Anbar:          { company: 'Middle Distribution Company',           shortCompany: 'Middle DC',         meters: 5832,  online: 94.8, lossIndex: 21.3, region: 'Middle',        status: 'Normal',   substations: 6,  feeders: 38, transformers: 510  },
  Najaf:          { company: 'Middle Euphrates Distribution Company', shortCompany: 'Mid-Euphrates DC',  meters: 5200,  online: 95.1, lossIndex: 20.9, region: 'Mid-Euphrates', status: 'Normal',   substations: 5,  feeders: 30, transformers: 390  },
  Karbala:        { company: 'Middle Euphrates Distribution Company', shortCompany: 'Mid-Euphrates DC',  meters: 4800,  online: 93.8, lossIndex: 22.4, region: 'Mid-Euphrates', status: 'Warning',  substations: 4,  feeders: 26, transformers: 360  },
  Babil:          { company: 'Middle Euphrates Distribution Company', shortCompany: 'Mid-Euphrates DC',  meters: 4906,  online: 95.3, lossIndex: 21.1, region: 'Mid-Euphrates', status: 'Normal',   substations: 4,  feeders: 28, transformers: 380  },
  Diwaniyah:      { company: 'Middle Euphrates Distribution Company', shortCompany: 'Mid-Euphrates DC',  meters: 4500,  online: 94.2, lossIndex: 23.0, region: 'Mid-Euphrates', status: 'Warning',  substations: 3,  feeders: 24, transformers: 320  },
  Basra:          { company: 'South Distribution Company',            shortCompany: 'South DC',          meters: 6200,  online: 91.8, lossIndex: 26.3, region: 'South',         status: 'Critical', substations: 7,  feeders: 46, transformers: 620  },
  Maysan:         { company: 'South Distribution Company',            shortCompany: 'South DC',          meters: 4501,  online: 92.4, lossIndex: 25.1, region: 'South',         status: 'Critical', substations: 4,  feeders: 28, transformers: 380  },
  'Dhi Qar':      { company: 'South Distribution Company',            shortCompany: 'South DC',          meters: 4300,  online: 93.0, lossIndex: 24.8, region: 'South',         status: 'Warning',  substations: 4,  feeders: 26, transformers: 340  },
  Muthanna:       { company: 'South Distribution Company',            shortCompany: 'South DC',          meters: 3603,  online: 93.7, lossIndex: 23.6, region: 'South',         status: 'Warning',  substations: 3,  feeders: 20, transformers: 270  },
  Nineveh:        { company: 'North Distribution Company',            shortCompany: 'North DC',          meters: 7200,  online: 93.1, lossIndex: 23.4, region: 'North',         status: 'Warning',  substations: 8,  feeders: 54, transformers: 720  },
  Kirkuk:         { company: 'North Distribution Company',            shortCompany: 'North DC',          meters: 5500,  online: 93.9, lossIndex: 22.8, region: 'North',         status: 'Warning',  substations: 5,  feeders: 36, transformers: 490  },
  'Salah Al-Din': { company: 'North Distribution Company',            shortCompany: 'North DC',          meters: 5230,  online: 94.6, lossIndex: 20.7, region: 'North',         status: 'Normal',   substations: 5,  feeders: 32, transformers: 440  },
};

const FEEDER_SAMPLES: Record<string, { feeders: string[]; transformers: string[] }> = {
  Baghdad:  { feeders: ['BG-KR-11-047', 'BG-KR-11-028', 'BG-RS-11-014', 'BG-SD-11-009'], transformers: ['DT-BG-KR-00482', 'DT-BG-RS-00841', 'DT-BG-SD-00193'] },
  Basra:    { feeders: ['BS-11-063', 'BS-11-041', 'BS-11-018', 'BS-11-027'],              transformers: ['DT-BS-00194', 'DT-BS-00387', 'DT-BS-00521'] },
  Nineveh:  { feeders: ['MO-11-028', 'MO-11-047', 'MO-11-063'],                           transformers: ['DT-MO-00431', 'DT-MO-00198'] },
};

const govStatusStyle = (s: string) => {
  if (s === 'Critical') return 'border-red-500/40 bg-red-500/5 hover:border-red-500/60';
  if (s === 'Warning')  return 'border-amber-500/40 bg-amber-500/5 hover:border-amber-500/60';
  return 'border-slate-700/40 bg-slate-800/40 hover:border-slate-600/60';
};

const govBadgeStyle = (s: string) => {
  if (s === 'Critical') return 'text-red-400 bg-red-400/10 border-red-400/20';
  if (s === 'Warning')  return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
  return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
};

// Schematic Iraq map — 5 geographic bands
const SCHEMATIC_REGIONS = [
  {
    id: 'north',
    label: 'Northern Region',
    govs: ['Nineveh', 'Kirkuk', 'Salah Al-Din'],
    dc: 'North DC',
    color: 'blue',
    span: 'col-span-3',
  },
  {
    id: 'west',
    label: 'Western (Anbar)',
    govs: ['Anbar'],
    dc: 'Middle DC',
    color: 'purple',
    span: 'col-span-1',
  },
  {
    id: 'baghdad',
    label: 'Baghdad',
    govs: ['Baghdad'],
    dc: 'Baghdad DC',
    color: 'indigo',
    span: 'col-span-1',
  },
  {
    id: 'central',
    label: 'Central',
    govs: ['Diyala', 'Wasit'],
    dc: 'Middle DC',
    color: 'violet',
    span: 'col-span-1',
  },
  {
    id: 'mideuph',
    label: 'Mid-Euphrates Region',
    govs: ['Najaf', 'Karbala', 'Babil', 'Diwaniyah'],
    dc: 'Mid-Euphrates DC',
    color: 'teal',
    span: 'col-span-3',
  },
  {
    id: 'south',
    label: 'Southern Region',
    govs: ['Basra', 'Maysan', 'Dhi Qar', 'Muthanna'],
    dc: 'South DC',
    color: 'amber',
    span: 'col-span-3',
  },
];

const regionColors: Record<string, { border: string; bg: string; text: string; dot: string }> = {
  blue:   { border: 'border-blue-500/30',   bg: 'bg-blue-500/8',   text: 'text-blue-300',   dot: 'bg-blue-400'   },
  purple: { border: 'border-purple-500/30', bg: 'bg-purple-500/8', text: 'text-purple-300', dot: 'bg-purple-400' },
  indigo: { border: 'border-indigo-500/30', bg: 'bg-indigo-500/8', text: 'text-indigo-300', dot: 'bg-indigo-400' },
  violet: { border: 'border-violet-500/30', bg: 'bg-violet-500/8', text: 'text-violet-300', dot: 'bg-violet-400' },
  teal:   { border: 'border-teal-500/30',   bg: 'bg-teal-500/8',   text: 'text-teal-300',   dot: 'bg-teal-400'   },
  amber:  { border: 'border-amber-500/30',  bg: 'bg-amber-500/8',  text: 'text-amber-300',  dot: 'bg-amber-400'  },
};

export default function GisPage() {
  const [selectedGov, setSelectedGov] = useState<string | null>(null);
  const { theme } = useTheme();

  const totalSubstations  = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.substations,  0);
  const totalFeeders      = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.feeders,      0);
  const totalTransformers = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.transformers, 0);
  const criticalGovs      = Object.entries(GOVERNORATE_DATA).filter(([, d]) => d.status === 'Critical');
  const criticalAlarms    = EVENTS_ALARMS.filter(e => e.severity === 'Critical' && e.status === 'Active').slice(0, 4);

  const govDetail      = selectedGov ? GOVERNORATE_DATA[selectedGov] : null;
  const sampleFeeders  = selectedGov ? (FEEDER_SAMPLES[selectedGov]?.feeders      ?? [`${selectedGov.slice(0, 2).toUpperCase()}-11-001`, `${selectedGov.slice(0, 2).toUpperCase()}-11-002`, `${selectedGov.slice(0, 2).toUpperCase()}-11-003`]) : [];
  const sampleTx       = selectedGov ? (FEEDER_SAMPLES[selectedGov]?.transformers ?? [`DT-${selectedGov.slice(0, 3).toUpperCase()}-001`, `DT-${selectedGov.slice(0, 3).toUpperCase()}-002`]) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Status Map"
        description="Schematic overview of Iraq national distribution network by region and governorate"
        icon={Map}
        iconColor="text-blue-400"
      >
        {MAPBOX_TOKEN ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-[10px] font-medium text-emerald-400">
            <MapPin size={10} />
            Live Mapbox Map · 15 Governorates
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-[10px] font-medium text-amber-400">
            <Layers size={10} />
            Set NEXT_PUBLIC_MAPBOX_TOKEN to enable live map
          </div>
        )}
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Smart Meters"        value={NATIONAL_KPIS.totalMeters} icon={Zap}       iconColor="text-blue-400"   subtitle="National deployment" />
        <KpiCard title="Primary Substations"       value={totalSubstations}          icon={Building2}  iconColor="text-purple-400" subtitle="132kV / 33kV / 11kV"  />
        <KpiCard title="11kV Distribution Feeders" value={totalFeeders}              icon={Map}        iconColor="text-teal-400"   subtitle="Active feeder count"   />
        <KpiCard title="Distribution Transformers" value={totalTransformers}         icon={AlertTriangle} iconColor="text-amber-400" subtitle="LV / 11kV transformers" />
      </div>

      {/* Interactive Map — Mapbox or placeholder */}
      {MAPBOX_TOKEN ? (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden" style={{ height: '420px' }}>
          <MapboxMap
            token={MAPBOX_TOKEN}
            theme={theme}
            governorateData={Object.fromEntries(
              Object.entries(GOVERNORATE_DATA).map(([k, v]) => [k, {
                status: v.status, meters: v.meters, online: v.online, company: v.company,
              }])
            )}
            onGovernorateClick={name => setSelectedGov(prev => prev === name ? null : name)}
            selectedGov={selectedGov}
          />
        </div>
      ) : (
        <div className="bg-slate-800/40 border border-blue-700/20 rounded-xl p-5 flex items-start gap-4">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg shrink-0">
            <Map size={22} className="text-blue-400" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-sm font-semibold text-white">Interactive GIS Map — Ready for Integration</h3>
              <Badge variant="default">Mapbox GL JS</Badge>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              The Mapbox map integration is configured. Add your access token as{' '}
              <code className="font-mono text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">NEXT_PUBLIC_MAPBOX_TOKEN</code>{' '}
              in your environment to enable the live interactive map with governorate markers, feeder routing, and real-time meter status overlays.
            </p>
          </div>
        </div>
      )}

      {/* Iraq Schematic — Baghdad Hub Layout */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-semibold text-white">Iraq National Grid — Regional Schematic</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Baghdad as national distribution hub · Click any governorate to inspect</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-400" />Critical</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" />Warning</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" />Normal</span>
          </div>
        </div>

        {/* Hub-spoke layout: 3-col grid, center column is the spine */}
        <div className="grid grid-cols-3 gap-2">

          {/* ── Left column: Western (Anbar) ── */}
          <div className="flex flex-col justify-center">
            {(() => {
              const region = SCHEMATIC_REGIONS[1]; // West
              const govEntries = region.govs.map(g => [g, GOVERNORATE_DATA[g]] as const).filter(([,d]) => d);
              const hasWarning = govEntries.some(([,d]) => d.status === 'Warning');
              const rc = regionColors[region.color];
              return (
                <div className={`rounded-xl border-2 ${rc.border} ${rc.bg} p-3.5 h-full`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${rc.dot}`} />
                    <span className={`text-[11px] font-bold tracking-wide uppercase ${rc.text}`}>{region.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mb-3">{region.dc}</div>
                  <div className="space-y-1.5">
                    {govEntries.map(([gov, data]) => (
                      <button key={gov} onClick={() => setSelectedGov(gov === selectedGov ? null : gov)}
                        className={`w-full px-2.5 py-2 rounded-lg border text-left transition-all ${govStatusStyle(data.status)} ${selectedGov === gov ? 'ring-2 ring-blue-400 ring-offset-1 ring-offset-transparent' : ''}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-white">{gov}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${govBadgeStyle(data.status)}`}>{data.status}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{formatPercent(data.online)} online</div>
                      </button>
                    ))}
                  </div>
                  {/* Horizontal spoke visual */}
                  <div className="mt-3 flex items-center gap-1">
                    <div className="flex-1 h-px border-t border-dashed border-blue-500/30" />
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500/40" />
                  </div>
                </div>
              );
            })()}
          </div>

          {/* ── Center column: North → Baghdad Hub → Mid-Euph → South ── */}
          <div className="flex flex-col gap-2">

            {/* Northern Region */}
            {(() => {
              const region = SCHEMATIC_REGIONS[0];
              const govEntries = region.govs.map(g => [g, GOVERNORATE_DATA[g]] as const).filter(([,d]) => d);
              const hasCritical = govEntries.some(([,d]) => d.status === 'Critical');
              const hasWarning  = govEntries.some(([,d]) => d.status === 'Warning');
              const rc = regionColors[region.color];
              return (
                <div className={`rounded-xl border-2 ${rc.border} ${rc.bg} p-3`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${rc.dot}`} />
                      <span className={`text-[11px] font-bold uppercase tracking-wide ${rc.text}`}>{region.label}</span>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${hasCritical ? govBadgeStyle('Critical') : hasWarning ? govBadgeStyle('Warning') : govBadgeStyle('Normal')}`}>
                      {hasCritical ? 'Critical' : hasWarning ? 'Warning' : 'Normal'}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-500 mb-2.5">{region.dc}</div>
                  <div className="flex gap-1.5 flex-wrap">
                    {govEntries.map(([gov, data]) => (
                      <button key={gov} onClick={() => setSelectedGov(gov === selectedGov ? null : gov)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition-all ${govStatusStyle(data.status)} ${selectedGov === gov ? 'ring-2 ring-blue-400' : ''}`}>
                        <div className="text-[10px] font-semibold text-white">{gov}</div>
                        <div className="text-[9px] text-slate-400">{formatPercent(data.online)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Vertical spoke — north to Baghdad */}
            <div className="flex justify-center">
              <div className="w-px h-4 border-l-2 border-dashed border-blue-500/40" />
            </div>

            {/* Baghdad Hub — visually dominant */}
            {(() => {
              const data = GOVERNORATE_DATA['Baghdad'];
              return (
                <div
                  className={`rounded-xl border-2 border-blue-500/70 p-4 relative ${selectedGov === 'Baghdad' ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-slate-900' : ''}`}
                  style={{ background: 'rgba(37,99,235,0.1)' }}
                >
                  {/* Hub badge */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-widest uppercase bg-blue-600 text-white border border-blue-500/50 shadow">
                      <span>★</span> National Hub
                    </span>
                  </div>
                  <div className="text-center mt-1">
                    <div className="text-sm font-bold text-white tracking-tight">Baghdad</div>
                    <div className="text-[10px] text-blue-300/80 mt-0.5">Baghdad Distribution Company</div>
                    <div className="flex items-center justify-center gap-3 mt-3 text-[10px]">
                      <div className="text-center">
                        <div className="font-bold text-white">{formatNumber(data.meters)}</div>
                        <div className="text-slate-500">meters</div>
                      </div>
                      <div className="w-px h-6 bg-blue-500/20" />
                      <div className="text-center">
                        <div className="font-bold text-emerald-400">{formatPercent(data.online)}</div>
                        <div className="text-slate-500">online</div>
                      </div>
                      <div className="w-px h-6 bg-blue-500/20" />
                      <div className="text-center">
                        <div className="font-bold text-amber-400">{data.substations}</div>
                        <div className="text-slate-500">substations</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedGov(selectedGov === 'Baghdad' ? null : 'Baghdad')}
                      className="mt-3 text-[10px] text-blue-400 hover:text-blue-300 transition-colors underline underline-offset-2"
                    >
                      {selectedGov === 'Baghdad' ? 'Deselect' : 'View details'}
                    </button>
                  </div>
                  {/* Horizontal spokes to left/right */}
                  <div className="absolute top-1/2 -left-3 -translate-y-1/2 w-3 h-px border-t-2 border-dashed border-blue-500/50" />
                  <div className="absolute top-1/2 -right-3 -translate-y-1/2 w-3 h-px border-t-2 border-dashed border-blue-500/50" />
                </div>
              );
            })()}

            {/* Vertical spoke — Baghdad to Mid-Euph */}
            <div className="flex justify-center">
              <div className="w-px h-4 border-l-2 border-dashed border-blue-500/40" />
            </div>

            {/* Mid-Euphrates */}
            {(() => {
              const region = SCHEMATIC_REGIONS[4];
              const govEntries = region.govs.map(g => [g, GOVERNORATE_DATA[g]] as const).filter(([,d]) => d);
              const hasCritical = govEntries.some(([,d]) => d.status === 'Critical');
              const hasWarning  = govEntries.some(([,d]) => d.status === 'Warning');
              const rc = regionColors[region.color];
              return (
                <div className={`rounded-xl border-2 ${rc.border} ${rc.bg} p-3`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${rc.dot}`} />
                      <span className={`text-[11px] font-bold uppercase tracking-wide ${rc.text}`}>{region.label}</span>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${hasCritical ? govBadgeStyle('Critical') : hasWarning ? govBadgeStyle('Warning') : govBadgeStyle('Normal')}`}>
                      {hasCritical ? 'Critical' : hasWarning ? 'Warning' : 'Normal'}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-500 mb-2.5">{region.dc}</div>
                  <div className="flex gap-1.5 flex-wrap">
                    {govEntries.map(([gov, data]) => (
                      <button key={gov} onClick={() => setSelectedGov(gov === selectedGov ? null : gov)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition-all ${govStatusStyle(data.status)} ${selectedGov === gov ? 'ring-2 ring-blue-400' : ''}`}>
                        <div className="text-[10px] font-semibold text-white">{gov}</div>
                        <div className="text-[9px] text-slate-400">{formatPercent(data.online)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Vertical spoke — Mid-Euph to South */}
            <div className="flex justify-center">
              <div className="w-px h-4 border-l-2 border-dashed border-blue-500/40" />
            </div>

            {/* Southern Region */}
            {(() => {
              const region = SCHEMATIC_REGIONS[5];
              const govEntries = region.govs.map(g => [g, GOVERNORATE_DATA[g]] as const).filter(([,d]) => d);
              const hasCritical = govEntries.some(([,d]) => d.status === 'Critical');
              const hasWarning  = govEntries.some(([,d]) => d.status === 'Warning');
              const rc = regionColors[region.color];
              return (
                <div className={`rounded-xl border-2 ${rc.border} ${rc.bg} p-3`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${rc.dot}`} />
                      <span className={`text-[11px] font-bold uppercase tracking-wide ${rc.text}`}>{region.label}</span>
                    </div>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${hasCritical ? govBadgeStyle('Critical') : hasWarning ? govBadgeStyle('Warning') : govBadgeStyle('Normal')}`}>
                      {hasCritical ? 'Critical' : hasWarning ? 'Warning' : 'Normal'}
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-500 mb-2.5">{region.dc}</div>
                  <div className="flex gap-1.5 flex-wrap">
                    {govEntries.map(([gov, data]) => (
                      <button key={gov} onClick={() => setSelectedGov(gov === selectedGov ? null : gov)}
                        className={`px-2.5 py-1.5 rounded-lg border text-left transition-all ${govStatusStyle(data.status)} ${selectedGov === gov ? 'ring-2 ring-blue-400' : ''}`}>
                        <div className="text-[10px] font-semibold text-white">{gov}</div>
                        <div className="text-[9px] text-slate-400">{formatPercent(data.online)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* ── Right column: Central (Diyala + Wasit) ── */}
          <div className="flex flex-col justify-center">
            {(() => {
              const region = SCHEMATIC_REGIONS[3]; // Central
              const govEntries = region.govs.map(g => [g, GOVERNORATE_DATA[g]] as const).filter(([,d]) => d);
              const hasWarning = govEntries.some(([,d]) => d.status === 'Warning');
              const rc = regionColors[region.color];
              return (
                <div className={`rounded-xl border-2 ${rc.border} ${rc.bg} p-3.5 h-full`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${rc.dot}`} />
                    <span className={`text-[11px] font-bold tracking-wide uppercase ${rc.text}`}>{region.label}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mb-3">{region.dc}</div>
                  <div className="space-y-1.5">
                    {govEntries.map(([gov, data]) => (
                      <button key={gov} onClick={() => setSelectedGov(gov === selectedGov ? null : gov)}
                        className={`w-full px-2.5 py-2 rounded-lg border text-left transition-all ${govStatusStyle(data.status)} ${selectedGov === gov ? 'ring-2 ring-blue-400 ring-offset-1 ring-offset-transparent' : ''}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-white">{gov}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${govBadgeStyle(data.status)}`}>{data.status}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{formatPercent(data.online)} online</div>
                      </button>
                    ))}
                  </div>
                  {/* Horizontal spoke visual */}
                  <div className="mt-3 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500/40" />
                    <div className="flex-1 h-px border-t border-dashed border-blue-500/30" />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Detail panel + company summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Governorate detail or placeholder */}
        <div className="lg:col-span-2">
          {selectedGov && govDetail ? (
            <div className="bg-slate-800/50 border border-blue-500/30 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">{selectedGov} Governorate</h3>
                  <p className="text-xs text-slate-500">{govDetail.company}</p>
                </div>
                <button onClick={() => setSelectedGov(null)} className="text-slate-500 hover:text-slate-300 p-1 rounded hover:bg-slate-700 transition-colors">
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {[
                  { label: 'Smart Meters',      value: formatNumber(govDetail.meters),          color: 'text-white' },
                  { label: 'Online Rate',        value: formatPercent(govDetail.online),         color: govDetail.online >= 95 ? 'text-emerald-400' : 'text-amber-400' },
                  { label: 'Loss Index',         value: formatPercent(govDetail.lossIndex),      color: govDetail.lossIndex > 25 ? 'text-red-400' : govDetail.lossIndex > 21 ? 'text-amber-400' : 'text-emerald-400' },
                  { label: 'Substations',        value: String(govDetail.substations),           color: 'text-white' },
                  { label: '11kV Feeders',       value: String(govDetail.feeders),               color: 'text-white' },
                  { label: 'Transformers',       value: String(govDetail.transformers),          color: 'text-white' },
                ].map(item => (
                  <div key={item.label} className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/30">
                    <div className="text-[10px] text-slate-500 mb-1">{item.label}</div>
                    <div className={`text-sm font-bold ${item.color}`}>{item.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">Sample 11kV Feeders</div>
                  <div className="space-y-1">
                    {sampleFeeders.map(f => (
                      <div key={f} className="flex items-center gap-2 bg-slate-800/60 rounded px-2.5 py-1.5 border border-slate-700/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                        <span className="font-mono text-[11px] text-slate-300">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">Sample Transformers</div>
                  <div className="space-y-1">
                    {sampleTx.map(t => (
                      <div key={t} className="flex items-center gap-2 bg-slate-800/60 rounded px-2.5 py-1.5 border border-slate-700/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                        <span className="font-mono text-[11px] text-slate-300">{t}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-white mb-3">Distribution Company Summary</h3>
              <div className="space-y-2">
                {DISTRIBUTION_COMPANIES.map(c => (
                  <div key={c.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
                    <div className="w-1 h-8 rounded-full shrink-0" style={{ background: c.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-white">{c.shortName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{c.governorates.join(' · ')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-white">{formatNumber(c.totalMeters)}</div>
                      <div className="text-[10px] text-slate-500">meters</div>
                    </div>
                    <div className="text-right w-16">
                      <div className={`text-xs font-bold ${c.readSuccessRate >= 96 ? 'text-emerald-400' : c.readSuccessRate >= 94 ? 'text-amber-400' : 'text-red-400'}`}>{c.readSuccessRate}%</div>
                      <div className="text-[10px] text-slate-500">read rate</div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-600 mt-3">Click any governorate on the schematic map above to inspect its details.</p>
            </div>
          )}
        </div>

        {/* Right panel: critical situations */}
        <div className="space-y-4">
          {criticalGovs.length > 0 && (
            <div className="bg-slate-800/50 border border-red-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={13} className="text-red-400" />
                <h3 className="text-sm font-semibold text-white">Critical Governorates</h3>
              </div>
              <div className="space-y-2">
                {criticalGovs.map(([gov, data]) => (
                  <button key={gov} onClick={() => setSelectedGov(gov)}
                    className="w-full flex items-center gap-2 bg-red-500/5 border border-red-500/20 rounded-lg px-3 py-2 text-left hover:border-red-500/40 transition-colors">
                    <span className="w-2 h-2 rounded-full bg-red-400 shrink-0 animate-pulse" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-white">{gov}</div>
                      <div className="text-[10px] text-slate-500">Loss: {formatPercent(data.lossIndex)} · Online: {formatPercent(data.online)}</div>
                    </div>
                    <ChevronRight size={12} className="text-slate-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={13} className="text-red-400" />
              <h3 className="text-sm font-semibold text-white">Active Critical Alarms</h3>
            </div>
            <div className="space-y-2">
              {criticalAlarms.length === 0 ? (
                <div className="text-xs text-slate-500 py-2">No critical alarms active</div>
              ) : criticalAlarms.map(e => (
                <div key={e.id} className="bg-red-500/5 border border-red-500/20 rounded-lg p-2.5">
                  <div className="text-xs font-medium text-white leading-tight">{e.type}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5 truncate">{e.meterNo} · {e.governorate}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
