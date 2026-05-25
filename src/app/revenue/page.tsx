'use client';
import { useState, useMemo } from 'react';
import { ShieldAlert, AlertTriangle, Users, DollarSign } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { RP_CASES } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatIQD, formatNumber, formatDateTime, severityColor } from '@/lib/utils';
import type { RevenueProtectionCase } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs shadow-xl">
      <div className="font-medium text-slate-300 mb-1">{label}</div>
      {payload.map((p: { color: string; name: string; value: number }, i: number) => (
        <div key={i} style={{ color: p.color }}>{p.name}: {typeof p.value === 'number' && p.value > 100000 ? formatIQD(p.value) : p.value}</div>
      ))}
    </div>
  );
};

const PIE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#3b82f6', '#8b5cf6', '#10b981', '#06b6d4', '#ec4899', '#84cc16'];

export default function RevenuePage() {
  const { success, info, warning } = useToast();
  const [cases, setCases] = useState<RevenueProtectionCase[]>(RP_CASES);
  const [companyFilter, setCompanyFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filtered = cases.filter(c => {
    if (companyFilter && !c.company.includes(companyFilter)) return false;
    if (severityFilter && c.severity !== severityFilter) return false;
    if (typeFilter && c.caseType !== typeFilter) return false;
    if (statusFilter && c.status !== statusFilter) return false;
    return true;
  });

  const openCases = cases.filter(c => c.status === 'Open' || c.status === 'Under Investigation').length;
  const confirmedTamper = cases.filter(c => ['Meter Cover Open', 'Terminal Cover Open', 'Magnetic Tamper', 'Reverse Energy'].includes(c.caseType)).length;
  const totalRevExposure = cases.reduce((s, c) => s + c.estimatedRevenueImpact, 0);
  const assignedTeams = new Set(cases.filter(c => c.assignedTeam).map(c => c.assignedTeam)).size;

  function updateCase(id: string, status: RevenueProtectionCase['status']) {
    setCases(prev => prev.map(c => c.id === id ? { ...c, status } : c));
  }

  // Chart data
  const caseTypeChart = useMemo(() => {
    const map: Record<string, number> = {};
    cases.forEach(c => { map[c.caseType] = (map[c.caseType] ?? 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name: name.split(' ').slice(0, 3).join(' '), value }));
  }, [cases]);

  const revenueByCompany = useMemo(() => DISTRIBUTION_COMPANIES.map(c => ({
    name: c.shortName,
    revenue: cases.filter(rp => rp.company === c.name).reduce((s, rp) => s + rp.estimatedRevenueImpact, 0),
  })), [cases]);

  const caseTypes = [...new Set(cases.map(c => c.caseType))];
  const allStatuses = [...new Set(cases.map(c => c.status))];

  const columns = [
    { key: 'caseNo', header: 'Case No.', render: (c: RevenueProtectionCase) => <span className="font-mono text-xs text-blue-300">{c.caseNo}</span> },
    { key: 'caseType', header: 'Case Type', render: (c: RevenueProtectionCase) => <span className="text-xs font-medium text-white">{c.caseType}</span> },
    { key: 'meterNo', header: 'Meter No.', render: (c: RevenueProtectionCase) => <span className="font-mono text-xs text-slate-400">{c.meterNo}</span> },
    { key: 'transformer', header: 'Transformer', render: (c: RevenueProtectionCase) => <span className="font-mono text-xs text-slate-400">{c.transformer}</span> },
    { key: 'feeder', header: 'Feeder', render: (c: RevenueProtectionCase) => <span className="font-mono text-xs text-slate-400">{c.feeder}</span> },
    { key: 'severity', header: 'Severity', render: (c: RevenueProtectionCase) => <Badge variant="severity">{c.severity}</Badge> },
    { key: 'estimatedLossKwh', header: 'Est. Loss (kWh)', render: (c: RevenueProtectionCase) => <span className="font-medium text-amber-400">{formatNumber(c.estimatedLossKwh)}</span> },
    { key: 'estimatedRevenueImpact', header: 'Est. Revenue Impact', render: (c: RevenueProtectionCase) => <span className="font-medium text-red-400">{formatIQD(c.estimatedRevenueImpact)}</span> },
    { key: 'status', header: 'Status', render: (c: RevenueProtectionCase) => <Badge variant="status">{c.status}</Badge> },
    { key: 'assignedTeam', header: 'Assigned Team', render: (c: RevenueProtectionCase) => <span className="text-xs text-slate-400">{c.assignedTeam}</span> },
    { key: 'openedAt', header: 'Opened At', render: (c: RevenueProtectionCase) => <span className="text-xs text-slate-400">{formatDateTime(c.openedAt)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (c: RevenueProtectionCase) => (
        <div className="flex gap-1 flex-wrap">
          {c.status === 'Open' && (
            <Button variant="secondary" size="sm" onClick={() => { updateCase(c.id, 'Under Investigation'); info('Investigation Started', `Case ${c.caseNo} opened for investigation`); }}>Investigate</Button>
          )}
          {c.status === 'Under Investigation' && (
            <Button variant="ghost" size="sm" onClick={() => { updateCase(c.id, 'Under Investigation'); info('Marked Under Review', `Case ${c.caseNo} marked for supervisor review`); }}>Review</Button>
          )}
          {(c.status === 'Open' || c.status === 'Under Investigation') && (
            <Button variant="warning" size="sm" onClick={() => { updateCase(c.id, 'Field Assigned'); success('Team Assigned', `Field investigation team assigned to ${c.caseNo}`); }}>Assign</Button>
          )}
          {(c.status === 'Under Investigation' || c.status === 'Field Assigned') && (
            <Button variant="primary" size="sm" onClick={() => { success('Service Order Created', `SO-${String(Date.now()).slice(-5)} created — Remote Disconnect queued for ${c.meterNo}`); }}>SO</Button>
          )}
          {c.status !== 'Closed' && c.status !== 'Resolved' && (
            <Button variant="danger" size="sm" onClick={() => { updateCase(c.id, 'Closed'); warning('Case Closed', `Case ${c.caseNo} closed and archived`); }}>Close</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Revenue Protection" description="Monitor and manage revenue protection cases, tamper investigations and financial exposure" icon={ShieldAlert} iconColor="text-red-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Open Cases" value={openCases} icon={AlertTriangle} iconColor="text-amber-400" subtitle="Open + under investigation" />
        <KpiCard title="Confirmed Tamper" value={confirmedTamper} icon={ShieldAlert} iconColor="text-red-400" subtitle="Meter interference detected" />
        <KpiCard title="Revenue Exposure" value={formatIQD(totalRevExposure)} icon={DollarSign} iconColor="text-red-400" subtitle="Total at-risk revenue" animate={false} />
        <KpiCard title="Assigned Field Teams" value={assignedTeams} icon={Users} iconColor="text-blue-400" subtitle="Active investigation teams" />
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.shortName }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-44" />
        <Select options={['Critical', 'High', 'Medium', 'Low'].map(s => ({ value: s, label: s }))} placeholder="All Severities" value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="w-36" />
        <Select options={caseTypes.map(t => ({ value: t, label: t }))} placeholder="All Case Types" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-52" />
        <Select options={allStatuses.map(s => ({ value: s, label: s }))} placeholder="All Statuses" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40" />
        {(companyFilter || severityFilter || typeFilter || statusFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setCompanyFilter(''); setSeverityFilter(''); setTypeFilter(''); setStatusFilter(''); }}>Clear</Button>
        )}
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">Revenue Protection Cases</h3>
          <span className="text-xs text-slate-500">{filtered.length} cases</span>
        </div>
        <DataTable columns={columns} data={filtered} pageSize={10} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Case Type Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Number of cases by type</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={caseTypeChart} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name">
                {caseTypeChart.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Revenue Exposure by Company</h3>
          <p className="text-xs text-slate-500 mb-3">Estimated IQD at risk per distribution company (national total ~4.5M IQD)</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={revenueByCompany} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`} tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="revenue" fill="#ef4444" radius={[2, 2, 0, 0]} name="Revenue at Risk (IQD)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
