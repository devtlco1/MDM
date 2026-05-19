'use client';
import { useState } from 'react';
import { Globe, Building2, Map, Gauge, Wifi, TrendingDown, AlertTriangle, Download } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { DISTRIBUTION_COMPANIES, NATIONAL_KPIS } from '@/data/companies';
import { formatPercent, formatNumber, relativeTime, statusColor, seededRandom } from '@/lib/utils';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs shadow-xl">
      <div className="font-medium text-slate-300 mb-1">{label}</div>
      {payload.map((p: { color: string; name: string; value: number }, i: number) => (
        <div key={i} style={{ color: p.color }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

const GOV_DETAILS: Record<string, { lossIndex: number; meters: number; online: number; status: 'Normal' | 'Warning' | 'Critical' }> = {
  Baghdad: { lossIndex: 18.4, meters: 24815, online: 95.6, status: 'Normal' },
  Diyala: { lossIndex: 24.1, meters: 6200, online: 93.2, status: 'Warning' },
  Wasit: { lossIndex: 22.8, meters: 5900, online: 94.1, status: 'Warning' },
  Anbar: { lossIndex: 21.3, meters: 5832, online: 94.8, status: 'Normal' },
  Najaf: { lossIndex: 20.9, meters: 5200, online: 95.1, status: 'Normal' },
  Karbala: { lossIndex: 22.4, meters: 4800, online: 93.8, status: 'Warning' },
  Babil: { lossIndex: 21.1, meters: 4906, online: 95.3, status: 'Normal' },
  Diwaniyah: { lossIndex: 23.0, meters: 4500, online: 94.2, status: 'Warning' },
  Basra: { lossIndex: 26.3, meters: 6200, online: 91.8, status: 'Critical' },
  Maysan: { lossIndex: 25.1, meters: 4501, online: 92.4, status: 'Critical' },
  'Dhi Qar': { lossIndex: 24.8, meters: 4300, online: 93.0, status: 'Warning' },
  Muthanna: { lossIndex: 23.6, meters: 3603, online: 93.7, status: 'Warning' },
  Nineveh: { lossIndex: 23.4, meters: 7200, online: 93.1, status: 'Warning' },
  Kirkuk: { lossIndex: 22.8, meters: 5500, online: 93.9, status: 'Warning' },
  'Salah Al-Din': { lossIndex: 20.7, meters: 5230, online: 94.6, status: 'Normal' },
};

const statusBadgeColor = (s: string) => {
  if (s === 'Critical') return 'text-red-400 bg-red-400/10 border-red-400/20';
  if (s === 'Warning') return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
  return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
};

const companyRows = DISTRIBUTION_COMPANIES.map((c, i) => ({
  id: c.id,
  name: c.name,
  governorates: c.governorates.join(', '),
  govCount: c.governorates.length,
  smartMeters: c.totalMeters,
  onlinePercent: parseFloat((c.onlineMeters / c.totalMeters * 100).toFixed(1)),
  readSuccessRate: c.readSuccessRate,
  lossIndex: c.lossIndex,
  openAlarms: c.openAlarms,
  billingReadiness: c.billingReadiness,
  lastSync: c.lastSync,
  color: c.color,
}));

const chartData = DISTRIBUTION_COMPANIES.map(c => ({
  name: c.shortName,
  'Read Rate': c.readSuccessRate,
  'Loss Index': c.lossIndex,
  'Billing Readiness': c.billingReadiness,
}));

export default function NationalGridPage() {
  const { success } = useToast();
  const [companyFilter, setCompanyFilter] = useState('');
  const [sortBy, setSortBy] = useState('');

  const filtered = companyRows
    .filter(r => !companyFilter || r.id === companyFilter)
    .sort((a, b) => {
      if (sortBy === 'loss') return b.lossIndex - a.lossIndex;
      if (sortBy === 'alarms') return b.openAlarms - a.openAlarms;
      if (sortBy === 'readrate') return a.readSuccessRate - b.readSuccessRate;
      return 0;
    });

  const allGovs = DISTRIBUTION_COMPANIES.flatMap(c =>
    c.governorates.map(g => ({ gov: g, company: c.shortName, companyId: c.id }))
  );

  const columns = [
    {
      key: 'name', header: 'Company Name',
      render: (row: typeof companyRows[0]) => (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: row.color }} />
          <span className="font-medium text-white text-xs">{row.name}</span>
        </div>
      ),
    },
    { key: 'governorates', header: 'Governorates', render: (row: typeof companyRows[0]) => <span className="text-xs text-slate-400">{row.governorates}</span> },
    { key: 'smartMeters', header: 'Smart Meters', render: (row: typeof companyRows[0]) => <span className="font-medium text-white">{formatNumber(row.smartMeters)}</span> },
    {
      key: 'onlinePercent', header: 'Online %',
      render: (row: typeof companyRows[0]) => (
        <span className={row.onlinePercent >= 95 ? 'text-emerald-400' : row.onlinePercent >= 92 ? 'text-amber-400' : 'text-red-400'}>
          {formatPercent(row.onlinePercent)}
        </span>
      ),
    },
    {
      key: 'readSuccessRate', header: 'Read Success %',
      render: (row: typeof companyRows[0]) => (
        <span className={row.readSuccessRate >= 96 ? 'text-emerald-400' : row.readSuccessRate >= 94 ? 'text-amber-400' : 'text-red-400'}>
          {formatPercent(row.readSuccessRate)}
        </span>
      ),
    },
    {
      key: 'lossIndex', header: 'Loss Index',
      render: (row: typeof companyRows[0]) => (
        <span className={row.lossIndex < 20 ? 'text-emerald-400 font-medium' : row.lossIndex < 25 ? 'text-amber-400 font-medium' : 'text-red-400 font-medium'}>
          {formatPercent(row.lossIndex)}
        </span>
      ),
    },
    { key: 'openAlarms', header: 'Open Alarms', render: (row: typeof companyRows[0]) => <span className="text-amber-400 font-medium">{row.openAlarms}</span> },
    {
      key: 'billingReadiness', header: 'Billing Readiness',
      render: (row: typeof companyRows[0]) => (
        <div className="flex items-center gap-2">
          <div className="w-20 bg-slate-700 rounded-full h-1.5">
            <div className="h-1.5 rounded-full bg-blue-400" style={{ width: `${row.billingReadiness}%` }} />
          </div>
          <span className="text-xs text-slate-300">{formatPercent(row.billingReadiness)}</span>
        </div>
      ),
    },
    { key: 'lastSync', header: 'Last Sync', render: (row: typeof companyRows[0]) => <span className="text-xs text-slate-400">{relativeTime(row.lastSync)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="National Grid Overview"
        description="Real-time status of all distribution companies and governorates across federal Iraq"
        icon={Globe}
        iconColor="text-blue-400"
      >
        <Button variant="ghost" size="sm" icon={Download} onClick={() => success('Report Exported', 'National Grid report downloaded successfully')}>Export Report</Button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Distribution Companies" value={5} icon={Building2} iconColor="text-blue-400" subtitle="Federal Iraq coverage" />
        <KpiCard title="Governorates Covered" value={14} icon={Map} iconColor="text-purple-400" subtitle="Out of 15 federal governorates" />
        <KpiCard title="Total Smart Meters" value={NATIONAL_KPIS.totalMeters} icon={Gauge} iconColor="text-emerald-400" subtitle="Nationwide deployment" />
        <KpiCard title="National Online Rate" value={`${formatPercent(NATIONAL_KPIS.onlineMeters / NATIONAL_KPIS.totalMeters * 100)}`} icon={Wifi} iconColor="text-teal-400" subtitle="Current fleet availability" animate={false} />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Select
          options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.id, label: c.shortName }))}
          placeholder="All Companies"
          value={companyFilter}
          onChange={e => setCompanyFilter(e.target.value)}
          className="w-52"
        />
        <Select
          options={[
            { value: 'loss', label: 'Sort by Loss Index (High→Low)' },
            { value: 'alarms', label: 'Sort by Open Alarms' },
            { value: 'readrate', label: 'Sort by Read Rate (Low→High)' },
          ]}
          placeholder="Default Sort"
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="w-60"
        />
        {(companyFilter || sortBy) && (
          <Button variant="ghost" size="sm" onClick={() => { setCompanyFilter(''); setSortBy(''); }}>Clear Filters</Button>
        )}
      </div>

      {/* Company Table */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-white mb-3">Distribution Company Status</h3>
        <DataTable columns={columns} data={filtered} pageSize={10} />
      </div>

      {/* Company Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Company Performance Comparison</h3>
          <p className="text-xs text-slate-500 mb-4">Read success rate vs loss index by company</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, bottom: 5, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Bar dataKey="Read Rate" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Loss Index" fill="#f59e0b" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Billing Readiness" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Governorate Status Grid */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Governorate Status Overview</h3>
          <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
            {allGovs.map(({ gov, company }) => {
              const detail = GOV_DETAILS[gov] ?? { lossIndex: 22, meters: 5000, online: 93, status: 'Warning' as const };
              return (
                <div key={gov} className="bg-slate-800 border border-slate-700/40 rounded-lg p-2">
                  <div className="text-xs font-semibold text-white truncate">{gov}</div>
                  <div className="text-xs text-slate-500 truncate mb-1.5">{company}</div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400">{formatPercent(detail.online)}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded border ${statusBadgeColor(detail.status)}`}>{detail.status}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Loss: {formatPercent(detail.lossIndex)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alert Summary */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
          <AlertTriangle size={14} className="text-amber-400" />
          Open Alarms by Company
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {DISTRIBUTION_COMPANIES.map(c => (
            <div key={c.id} className="bg-slate-800 border border-slate-700/40 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-amber-400">{c.openAlarms}</div>
              <div className="text-xs font-medium text-white mt-1">{c.shortName}</div>
              <div className="text-xs text-slate-500 mt-1">
                {c.lossIndex > 24 ? 'High risk' : c.lossIndex > 21 ? 'Medium risk' : 'Normal'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
