'use client';
import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Map, Building2, Zap, AlertTriangle, X, ChevronRight, Layers, MapPin } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { DISTRIBUTION_COMPANIES, NATIONAL_KPIS, GOVERNORATE_LABELS } from '@/data/companies';
import { EVENTS_ALARMS } from '@/data';
import { METER_POOL } from '@/data/meters';
import { GOVERNORATE_COORDS, clusterMeterCoords } from '@/lib/map-coords';
import { GOVERNORATE_DEPLOYMENT, GOVERNORATE_NETWORK } from '@/data/meter-config';
import { formatNumber, formatPercent } from '@/lib/utils';
import { useTheme } from '@/components/ui/theme-provider';
import type { MapMeterPoint } from '@/components/ui/mapbox-map';

const MapboxMap = dynamic(
  () => import('@/components/ui/mapbox-map').then(m => ({ default: m.MapboxMap })),
  { ssr: false, loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-800/40 rounded-lg">
      <div className="text-xs text-slate-500">Loading map…</div>
    </div>
  )}
);

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

function buildGovData() {
  const data: Record<string, {
    company: string; shortCompany: string; meters: number; online: number; lossIndex: number;
    region: string; status: 'Normal' | 'Warning' | 'Critical';
    substations: number; feeders: number; transformers: number;
  }> = {};

  GOVERNORATE_DEPLOYMENT.forEach(g => {
    const company = DISTRIBUTION_COMPANIES.find(c => c.id === g.companyId)!;
    const govMeters = METER_POOL.filter(m => m.governorate === g.key);
    const onlineCount = govMeters.filter(m => m.communicationStatus === 'Online').length;
    const onlinePct = govMeters.length ? (onlineCount / govMeters.length) * 100 : 0;
    const hasTamper = govMeters.some(m => m.tamperStatus !== 'Clear');
    const hasOffline = govMeters.some(m => m.communicationStatus === 'Offline');

    data[g.key] = {
      company: company.name,
      shortCompany: company.shortName,
      meters: govMeters.length,
      online: parseFloat(onlinePct.toFixed(1)),
      lossIndex: company.lossIndex,
      region: g.label,
      status: hasTamper || company.lossIndex > 22 ? 'Warning' : hasOffline ? 'Warning' : 'Normal',
      substations: 1,
      feeders: 1,
      transformers: 1,
    };
  });
  return data;
}

const GOVERNORATE_DATA = buildGovData();

const FEEDER_SAMPLES: Record<string, { feeders: string[]; transformers: string[] }> = Object.fromEntries(
  Object.entries(GOVERNORATE_NETWORK).map(([gov, net]) => [
    gov,
    { feeders: [net.feeder], transformers: [net.transformer] },
  ]),
);

function buildMapMeterPoints(): MapMeterPoint[] {
  const points: MapMeterPoint[] = [];
  GOVERNORATE_DEPLOYMENT.forEach(deploy => {
    const meters = METER_POOL.filter(m => m.governorate === deploy.key);
    const center = GOVERNORATE_COORDS[deploy.key];
    if (!center) return;
    const coords = clusterMeterCoords(center, meters.length, deploy.key.charCodeAt(0));
    meters.forEach((m, i) => {
      points.push({
        id: m.id,
        meterNo: m.meterNo,
        governorate: m.governorate,
        lng: coords[i][0],
        lat: coords[i][1],
        relayStatus: m.relayStatus,
        communicationStatus: m.communicationStatus,
        customerName: m.customerName,
      });
    });
  });
  return points;
}

export default function GisPage() {
  const [selectedGov, setSelectedGov] = useState<string | null>(null);
  const { theme } = useTheme();
  const mapMeterPoints = useMemo(() => buildMapMeterPoints(), []);

  const totalSubstations  = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.substations, 0);
  const totalFeeders      = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.feeders, 0);
  const totalTransformers = Object.values(GOVERNORATE_DATA).reduce((s, d) => s + d.transformers, 0);
  const criticalGovs      = Object.entries(GOVERNORATE_DATA).filter(([, d]) => d.status === 'Critical');
  const criticalAlarms    = EVENTS_ALARMS.filter(e => e.severity === 'Critical' && e.status === 'Active').slice(0, 4);

  const govDetail     = selectedGov ? GOVERNORATE_DATA[selectedGov] : null;
  const sampleFeeders = selectedGov ? (FEEDER_SAMPLES[selectedGov]?.feeders ?? []) : [];
  const sampleTx      = selectedGov ? (FEEDER_SAMPLES[selectedGov]?.transformers ?? []) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Network Status Map"
        description={`${NATIONAL_KPIS.totalMeters} smart meters · residential clusters per city · Sunrise HES`}
        icon={Map}
        iconColor="text-blue-400"
      >
        {MAPBOX_TOKEN ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded text-[10px] font-medium text-emerald-400">
            <MapPin size={10} />
            Live Map · {GOVERNORATE_DEPLOYMENT.length} Governorates · {NATIONAL_KPIS.totalMeters} Meters
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 rounded text-[10px] font-medium text-amber-400">
            <Layers size={10} />
            Set NEXT_PUBLIC_MAPBOX_TOKEN to enable live map
          </div>
        )}
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Smart Meters" value={NATIONAL_KPIS.totalMeters} icon={Zap} iconColor="text-blue-400" subtitle="National fleet" />
        <KpiCard title="Substations" value={totalSubstations} icon={Building2} iconColor="text-purple-400" subtitle="Network nodes" />
        <KpiCard title="11kV Feeders" value={totalFeeders} icon={Map} iconColor="text-teal-400" subtitle="Active feeders" />
        <KpiCard title="Transformers" value={totalTransformers} icon={AlertTriangle} iconColor="text-amber-400" subtitle="Distribution transformers" />
      </div>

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
            meterPoints={mapMeterPoints}
            onGovernorateClick={name => setSelectedGov(prev => prev === name ? null : name)}
            onMeterClick={m => setSelectedGov(m.governorate)}
            selectedGov={selectedGov}
          />
        </div>
      ) : (
        <div className="bg-slate-800/40 border border-blue-700/20 rounded-xl p-5 flex items-start gap-4">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg shrink-0">
            <Map size={22} className="text-blue-400" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-white">Interactive GIS Map</h3>
            <p className="text-xs text-slate-400 mt-1">
              Add <code className="font-mono text-blue-400 bg-blue-500/10 px-1 rounded">NEXT_PUBLIC_MAPBOX_TOKEN</code> to view
              {NATIONAL_KPIS.totalMeters} meters in Baghdad, Najaf, Wasit (Kut), Nineveh, and Maysan (Amarah).
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-400 px-1">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-indigo-500 ring-2 ring-indigo-400/40" />MDMS — Baghdad</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Regional HES</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Relay Connected</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" />Relay Disconnected</span>
        <span className="flex items-center gap-1.5"><span className="w-8 h-0.5 bg-blue-400 rounded" />HES → MDMS</span>
        <span className="flex items-center gap-1.5"><span className="w-8 h-0.5 bg-emerald-400/70 rounded" />Meter → HES</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          {selectedGov && govDetail ? (
            <div className="bg-slate-800/50 border border-blue-500/30 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">{GOVERNORATE_LABELS[selectedGov] ?? selectedGov}</h3>
                  <p className="text-xs text-slate-500">{govDetail.company}</p>
                </div>
                <button onClick={() => setSelectedGov(null)} className="text-slate-500 hover:text-slate-300 p-1 rounded hover:bg-slate-700 transition-colors">
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {[
                  { label: 'Smart Meters', value: formatNumber(govDetail.meters), color: 'text-white' },
                  { label: 'Online Rate', value: formatPercent(govDetail.online), color: govDetail.online >= 90 ? 'text-emerald-400' : 'text-amber-400' },
                  { label: 'Loss Index', value: formatPercent(govDetail.lossIndex), color: govDetail.lossIndex > 22 ? 'text-red-400' : 'text-emerald-400' },
                  { label: 'Substations', value: String(govDetail.substations), color: 'text-white' },
                  { label: 'Feeders', value: String(govDetail.feeders), color: 'text-white' },
                  { label: 'Transformers', value: String(govDetail.transformers), color: 'text-white' },
                ].map(item => (
                  <div key={item.label} className="bg-slate-800/60 rounded-lg p-3 border border-slate-700/30">
                    <div className="text-[10px] text-slate-500 mb-1">{item.label}</div>
                    <div className={`text-sm font-bold ${item.color}`}>{item.value}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">11kV Feeders</div>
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
                  <div className="text-xs font-medium text-slate-400 mb-2">Transformers</div>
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
              <h3 className="text-sm font-semibold text-white mb-3">Distribution Companies</h3>
              <div className="space-y-2">
                {DISTRIBUTION_COMPANIES.map(c => (
                  <div key={c.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700/30">
                    <div className="w-1 h-8 rounded-full shrink-0" style={{ background: c.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-white">{c.shortName}</div>
                      <div className="text-[10px] text-slate-500">{c.governorates.map(g => GOVERNORATE_LABELS[g] ?? g).join(' · ')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-white">{c.totalMeters}</div>
                      <div className="text-[10px] text-slate-500">meters</div>
                    </div>
                    <div className="text-right w-16">
                      <div className={`text-xs font-bold ${c.readSuccessRate >= 96 ? 'text-emerald-400' : 'text-amber-400'}`}>{c.readSuccessRate}%</div>
                      <div className="text-[10px] text-slate-500">read rate</div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-600 mt-3">Select a governorate hub or meter on the map for details.</p>
            </div>
          )}
        </div>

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
                      <div className="text-xs font-medium text-white">{GOVERNORATE_LABELS[gov] ?? gov}</div>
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
              <h3 className="text-sm font-semibold text-white">Active Alarms</h3>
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
