'use client';
import { useState } from 'react';
import {
  LayoutDashboard, Gauge, Wifi, CheckCircle, ShieldAlert, DollarSign,
  TrendingDown, Server, RefreshCw, Download, AlertTriangle, Activity,
  WifiOff, FlaskConical, Bell,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { NATIONAL_KPIS, DISTRIBUTION_COMPANIES } from '@/data/companies';
import { EVENTS_ALARMS } from '@/data';
import { formatPercent, formatIQD, relativeTime } from '@/lib/utils';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';

const READ_TREND = [
  { day: 'May 12', rate: 94.1 }, { day: 'May 13', rate: 95.3 }, { day: 'May 14', rate: 94.8 },
  { day: 'May 15', rate: 96.1 }, { day: 'May 16', rate: 95.7 }, { day: 'May 17', rate: 96.9 }, { day: 'May 18', rate: 96.4 },
];

const LOSS_TREND = [
  { month: 'Nov', loss: 24.1 }, { month: 'Dec', loss: 23.8 }, { month: 'Jan', loss: 23.2 },
  { month: 'Feb', loss: 22.7 }, { month: 'Mar', loss: 22.1 }, { month: 'Apr', loss: 21.9 }, { month: 'May', loss: 21.7 },
];

const BILLING_DATA = DISTRIBUTION_COMPANIES.map(c => ({ name: c.shortName, readiness: c.billingReadiness }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs shadow-xl">
      <div className="font-medium text-slate-300 mb-1">{label}</div>
      {payload.map((p: { color: string; name: string; value: number }, i: number) => (
        <div key={i} style={{ color: p.color }}>{p.name}: {p.value}%</div>
      ))}
    </div>
  );
};

const SYSTEM_HEALTH = [
  { label: 'MDMS Application Server', status: 'Healthy', detail: 'CPU 12% · Memory 38%', ok: true },
  { label: 'VEE Processing Engine', status: 'Healthy', detail: 'Queue: 7,912 items', ok: true },
  { label: 'HES Gateway — Sunrise', status: 'Connected', detail: 'Latency 214ms', ok: true },
  { label: 'HES Gateway — Fluentgrid', status: 'Degraded', detail: 'Latency 892ms', ok: false },
  { label: 'Billing / CIS Integration', status: 'Connected', detail: 'Last sync: 1h ago', ok: true },
  { label: 'Database Cluster', status: 'Healthy', detail: 'Replication lag: 0ms', ok: true },
  { label: 'GIS Integration', status: 'Degraded', detail: 'Reconnecting…', ok: false },
  { label: 'Meter Data Platform', status: 'Healthy', detail: '98,687 meters loaded', ok: true },
];

export default function CommandCenter() {
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const criticalAlarms = EVENTS_ALARMS.filter(e => e.severity === 'Critical' && e.status === 'Active').slice(0, 5);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => { setRefreshing(false); setLastRefresh(new Date()); }, 1500);
  };

  const hesHealthy = SYSTEM_HEALTH.filter(s => s.ok).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Command Center"
        description="National operational status — Ministry of Electricity, Republic of Iraq"
        icon={LayoutDashboard}
        iconColor="text-blue-400"
      >
        <span className="text-xs text-slate-500">Updated {relativeTime(lastRefresh.toISOString())}</span>
        <Button variant="secondary" size="sm" icon={RefreshCw} loading={refreshing} onClick={handleRefresh}>Refresh</Button>
        <Button variant="ghost" size="sm" icon={Download} onClick={() => { const ts = new Date().toISOString().split('T')[0]; const a = document.createElement('a'); a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(`Iraq National MDMS — Command Center Export\nDate: ${ts}\nTotal Meters: ${NATIONAL_KPIS.totalMeters.toLocaleString()}\nOnline Meters: ${NATIONAL_KPIS.onlineMeters.toLocaleString()}\nRead Success Rate: ${NATIONAL_KPIS.readSuccessRate}%\nNational Loss Index: ${NATIONAL_KPIS.nationalLossIndex}%`); a.download = `MDMS-Dashboard-${ts}.txt`; a.click(); }}>Export</Button>
      </PageHeader>

      {/* Operational Status Banner */}
      <div className="bg-slate-800/40 border border-slate-700/40 rounded-lg px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">Operational</span>
          </div>
          <div className="w-px h-4 bg-slate-700" />
          <p className="text-xs text-slate-400 leading-relaxed">
            All 8 distribution companies reporting normally ·{' '}
            Campaign <span className="text-slate-300 font-medium">RC-20260518-0041</span> completed at{' '}
            <span className="text-slate-300 font-medium">96.4% success</span> ·{' '}
            Fluentgrid UHES gateway degraded — field team notified
          </p>
        </div>
      </div>

      {/* Primary KPIs — 8 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          title="Total Smart Meters"
          value={NATIONAL_KPIS.totalMeters}
          icon={Gauge}
          iconColor="text-blue-400"
          subtitle="Nationwide deployment"
          trend={{ value: 2.1, label: 'vs last month' }}
        />
        <KpiCard
          title="Online Meters"
          value={NATIONAL_KPIS.onlineMeters}
          icon={Wifi}
          iconColor="text-emerald-400"
          subtitle={`${formatPercent(NATIONAL_KPIS.onlineMeters / NATIONAL_KPIS.totalMeters * 100)} of fleet`}
          trend={{ value: 0.8, label: 'vs yesterday' }}
        />
        <KpiCard
          title="Read Success Rate"
          value={`${NATIONAL_KPIS.readSuccessRate}%`}
          icon={CheckCircle}
          iconColor="text-emerald-400"
          subtitle="Last billing cycle"
          animate={false}
          trend={{ value: 0.3, label: 'vs last cycle' }}
        />
        <KpiCard
          title="Billing-Ready Reads"
          value={NATIONAL_KPIS.billingReadyReads}
          icon={CheckCircle}
          iconColor="text-teal-400"
          subtitle="Cleared for CIS export"
        />
        <KpiCard
          title="Critical Alarms"
          value={criticalAlarms.length}
          icon={AlertTriangle}
          iconColor="text-red-400"
          subtitle="Active · unacknowledged"
        />
        <KpiCard
          title="Revenue Exposure"
          value={formatIQD(NATIONAL_KPIS.estimatedRevenueExposureIqd)}
          icon={DollarSign}
          iconColor="text-amber-400"
          subtitle="At-risk estimated revenue"
          animate={false}
        />
        <KpiCard
          title="National Loss Index"
          value={`${NATIONAL_KPIS.nationalLossIndex}%`}
          icon={TrendingDown}
          iconColor="text-orange-400"
          subtitle="Technical + non-technical"
          animate={false}
          trend={{ value: -0.2, label: 'improvement' }}
        />
        <KpiCard
          title="HES Gateway Health"
          value={`${hesHealthy} / ${SYSTEM_HEALTH.length}`}
          icon={Server}
          iconColor={hesHealthy === SYSTEM_HEALTH.length ? 'text-emerald-400' : 'text-amber-400'}
          subtitle="Systems nominal · 1 degraded"
          animate={false}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Read Success Rate — 7-Day Trend</h3>
              <p className="text-xs text-slate-500">National daily read success %</p>
            </div>
            <Badge variant="status">Live</Badge>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={READ_TREND} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis domain={[90, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="rate" stroke="#3b82f6" fill="url(#rg)" strokeWidth={2} name="Read Rate" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Loss Index — 6-Month Trend</h3>
            <p className="text-xs text-slate-500">Combined technical & non-technical loss</p>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={LOSS_TREND} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis domain={[18, 28]} tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip content={<ChartTooltip />} />
              <Line type="monotone" dataKey="loss" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 3 }} name="Loss %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribution Companies + Billing + Alarms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Distribution Company Performance</h3>
            <span className="text-[10px] text-slate-600 uppercase tracking-widest">May 2026</span>
          </div>
          <div className="space-y-1.5">
            {DISTRIBUTION_COMPANIES.map(c => (
              <div key={c.id} className="flex items-center gap-3 px-3 py-2 bg-slate-800/60 rounded-lg border border-slate-700/30">
                <div className="w-1.5 h-8 rounded-full shrink-0" style={{ background: c.color }} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-white">{c.shortName}</div>
                  <div className="text-[10px] text-slate-500 truncate">{c.governorates.slice(0, 3).join(', ')}{c.governorates.length > 3 ? ` +${c.governorates.length - 3}` : ''}</div>
                </div>
                <div className="text-right hidden sm:block w-20">
                  <div className="text-xs font-semibold text-white">{c.totalMeters.toLocaleString()}</div>
                  <div className="text-[10px] text-slate-600">meters</div>
                </div>
                <div className="text-right hidden md:block w-16">
                  <div className={`text-xs font-semibold ${c.readSuccessRate >= 96 ? 'text-emerald-400' : c.readSuccessRate >= 94 ? 'text-amber-400' : 'text-red-400'}`}>{formatPercent(c.readSuccessRate)}</div>
                  <div className="text-[10px] text-slate-600">read rate</div>
                </div>
                <div className="text-right hidden lg:block w-16">
                  <div className={`text-xs font-semibold ${c.lossIndex < 20 ? 'text-emerald-400' : c.lossIndex < 25 ? 'text-amber-400' : 'text-red-400'}`}>{formatPercent(c.lossIndex)}</div>
                  <div className="text-[10px] text-slate-600">loss index</div>
                </div>
                <div className="text-right w-12">
                  <div className={`text-xs font-semibold ${c.openAlarms > 5 ? 'text-red-400' : c.openAlarms > 0 ? 'text-amber-400' : 'text-slate-400'}`}>{c.openAlarms}</div>
                  <div className="text-[10px] text-slate-600">alarms</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Billing Readiness</h3>
              <span className="text-[10px] text-slate-600">May 2026</span>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={BILLING_DATA} layout="vertical" margin={{ top: 0, right: 5, bottom: 0, left: 0 }}>
                <XAxis type="number" domain={[80, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 10 }} width={72} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="readiness" fill="#3b82f6" radius={[0, 3, 3, 0]} name="Readiness %" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">Critical Alarms</h3>
              <a href="/events" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">View all →</a>
            </div>
            {criticalAlarms.length === 0 ? (
              <div className="text-xs text-slate-500 py-2">No critical alarms active</div>
            ) : (
              <div className="space-y-1.5">
                {criticalAlarms.map(e => (
                  <div key={e.id} className="flex items-start gap-2 p-2 bg-red-500/5 border border-red-500/15 rounded-md">
                    <AlertTriangle size={11} className="text-red-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-white leading-tight">{e.type}</div>
                      <div className="text-[10px] text-slate-600 truncate">{e.meterNo} · {e.governorate}</div>
                    </div>
                    <div className="text-[10px] text-slate-600 shrink-0">{relativeTime(e.detectedAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* System Health */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">System Health</h3>
          <span className="text-[10px] text-slate-500">All systems</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {SYSTEM_HEALTH.map((s, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 bg-slate-800 rounded-lg border border-slate-700/30">
              <div className="min-w-0 mr-2">
                <div className="text-xs text-slate-300 truncate">{s.label}</div>
                <div className="text-[10px] text-slate-600">{s.detail}</div>
              </div>
              <Badge variant="status">{s.status}</Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Secondary metrics strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg px-4 py-3 flex items-center gap-3">
          <FlaskConical size={14} className="text-purple-400 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">VEE Queue</div>
            <div className="text-sm font-semibold text-white">{NATIONAL_KPIS.readsUnderVee.toLocaleString()} reads</div>
          </div>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg px-4 py-3 flex items-center gap-3">
          <Bell size={14} className="text-amber-400 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">Open Events</div>
            <div className="text-sm font-semibold text-white">{NATIONAL_KPIS.openEvents.toLocaleString()} unacknowledged</div>
          </div>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/30 rounded-lg px-4 py-3 flex items-center gap-3">
          <WifiOff size={14} className="text-red-400 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">Offline Meters</div>
            <div className="text-sm font-semibold text-white">{NATIONAL_KPIS.offlineMeters.toLocaleString()} requiring attention</div>
          </div>
        </div>
      </div>
    </div>
  );
}
