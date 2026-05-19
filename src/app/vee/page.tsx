'use client';
import { useState, useMemo } from 'react';
import { FlaskConical, AlertTriangle, CheckCircle, Clock, XCircle, BarChart2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { useToast } from '@/components/ui/toast';
import { VEE_EXCEPTIONS } from '@/data';
import { formatDateTime, formatNumber, severityColor } from '@/lib/utils';
import type { VeeException } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const TABS = ['Validation Exceptions', 'Estimated Reads', 'Edited Reads', 'Approved for Billing', 'Rejected Reads'] as const;
type Tab = typeof TABS[number];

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

export default function VeePage() {
  const { success, info, warning } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('Validation Exceptions');
  const [exceptions, setExceptions] = useState<VeeException[]>(VEE_EXCEPTIONS);

  const openExceptions = exceptions.filter(e => e.status === 'Open');
  const underReview = exceptions.filter(e => e.status === 'Under Review');
  const estimated = exceptions.filter(e => e.status === 'Estimated');
  const approved = exceptions.filter(e => e.status === 'Approved');
  const rejected = exceptions.filter(e => e.status === 'Rejected');
  const edited = exceptions.filter(e => e.status === 'Edited');

  const tabData: Record<Tab, VeeException[]> = {
    'Validation Exceptions': [...openExceptions, ...underReview],
    'Estimated Reads': estimated,
    'Edited Reads': edited,
    'Approved for Billing': approved,
    'Rejected Reads': rejected,
  };

  function updateStatus(id: string, status: VeeException['status']) {
    setExceptions(prev => prev.map(e => e.id === id ? { ...e, status } : e));
  }

  // Exception type distribution
  const typeChart = useMemo(() => {
    const map: Record<string, number> = {};
    exceptions.forEach(e => { map[e.exceptionType] = (map[e.exceptionType] ?? 0) + 1; });
    return Object.entries(map).map(([name, count]) => ({ name: name.split(' ').slice(0, 2).join(' '), count })).sort((a, b) => b.count - a.count);
  }, [exceptions]);

  const severityCounts = {
    Critical: exceptions.filter(e => e.severity === 'Critical').length,
    High: exceptions.filter(e => e.severity === 'High').length,
    Medium: exceptions.filter(e => e.severity === 'Medium').length,
    Low: exceptions.filter(e => e.severity === 'Low').length,
  };

  const exceptionColumns = [
    { key: 'id', header: 'Exception ID', render: (e: VeeException) => <span className="font-mono text-xs text-blue-300">{e.id}</span> },
    { key: 'meterNo', header: 'Meter No.', render: (e: VeeException) => <span className="font-mono text-xs">{e.meterNo}</span> },
    {
      key: 'exceptionType', header: 'Exception Type',
      render: (e: VeeException) => <span className="text-xs font-medium text-white">{e.exceptionType}</span>,
    },
    { key: 'severity', header: 'Severity', render: (e: VeeException) => <Badge variant="severity">{e.severity}</Badge> },
    { key: 'detectedAt', header: 'Detected At', render: (e: VeeException) => <span className="text-xs text-slate-400">{formatDateTime(e.detectedAt)}</span> },
    { key: 'currentValue', header: 'Current Value', render: (e: VeeException) => <span className="font-medium text-amber-400">{formatNumber(e.currentValue, 1)} kWh</span> },
    { key: 'expectedRange', header: 'Expected Range', render: (e: VeeException) => <span className="text-xs text-slate-400">{e.expectedRange}</span> },
    { key: 'status', header: 'Status', render: (e: VeeException) => <Badge variant="status">{e.status}</Badge> },
    { key: 'assignedTo', header: 'Assigned To', render: (e: VeeException) => <span className="text-xs text-slate-300">{e.assignedTo}</span> },
    { key: 'recommendedAction', header: 'Recommended Action', render: (e: VeeException) => <span className="text-xs text-slate-400 max-w-36 block truncate" title={e.recommendedAction}>{e.recommendedAction}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (e: VeeException) => (
        <div className="flex gap-1">
          {(e.status === 'Open' || e.status === 'Under Review') && (
            <>
              <Button variant="success" size="sm" onClick={() => { updateStatus(e.id, 'Approved'); success('Approved', `Exception ${e.id} approved for billing`); }}>Approve</Button>
              <Button variant="secondary" size="sm" onClick={() => { updateStatus(e.id, 'Estimated'); info('Estimated', `Read estimated for ${e.meterNo}`); }}>Estimate</Button>
              <Button variant="danger" size="sm" onClick={() => { updateStatus(e.id, 'Rejected'); warning('Rejected', `Exception ${e.id} rejected`); }}>Reject</Button>
            </>
          )}
          {e.status === 'Approved' && (
            <Button variant="primary" size="sm" onClick={() => success('Sent', `${e.meterNo} sent to billing`)}>Send to Billing</Button>
          )}
          {e.status === 'Open' && (
            <Button variant="ghost" size="sm" onClick={() => { updateStatus(e.id, 'Under Review'); info('Work Order', `Field inspection created for ${e.meterNo}`); }}>Inspect</Button>
          )}
        </div>
      ),
    },
  ];

  const approvedColumns = [
    { key: 'id', header: 'Exception ID', render: (e: VeeException) => <span className="font-mono text-xs text-blue-300">{e.id}</span> },
    { key: 'meterNo', header: 'Meter No.', render: (e: VeeException) => <span className="font-mono text-xs">{e.meterNo}</span> },
    { key: 'exceptionType', header: 'Exception Type', render: (e: VeeException) => <span className="text-xs text-white">{e.exceptionType}</span> },
    { key: 'severity', header: 'Severity', render: (e: VeeException) => <Badge variant="severity">{e.severity}</Badge> },
    { key: 'currentValue', header: 'Value (kWh)', render: (e: VeeException) => <span className="font-medium">{formatNumber(e.currentValue, 1)}</span> },
    { key: 'assignedTo', header: 'Approved By', render: (e: VeeException) => <span className="text-xs text-slate-300">{e.assignedTo}</span> },
    { key: 'company', header: 'Company', render: (e: VeeException) => <span className="text-xs text-slate-400">{e.company.replace(' Distribution Company', ' DC')}</span> },
    { key: 'status', header: 'Status', render: (e: VeeException) => <Badge variant="status">{e.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="VEE Workbench" description="Validation, Estimation & Editing of meter readings prior to billing approval" icon={FlaskConical} iconColor="text-purple-400" />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard title="Open Exceptions" value={openExceptions.length} icon={AlertTriangle} iconColor="text-amber-400" subtitle="Requires action" />
        <KpiCard title="Under Review" value={underReview.length} icon={Clock} iconColor="text-blue-400" subtitle="Being investigated" />
        <KpiCard title="Estimated Reads" value={estimated.length} icon={BarChart2} iconColor="text-purple-400" subtitle="Algorithmically filled" />
        <KpiCard title="Approved" value={approved.length} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Ready for billing" />
        <KpiCard title="Rejected" value={rejected.length} icon={XCircle} iconColor="text-red-400" subtitle="Failed VEE check" />
        <KpiCard title="Edited" value={edited.length} icon={FlaskConical} iconColor="text-teal-400" subtitle="Manually corrected" />
      </div>

      {/* Severity breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(severityCounts).map(([sev, cnt]) => (
          <div key={sev} className={`rounded-lg border p-3 ${severityColor(sev)}`}>
            <div className="text-2xl font-bold">{cnt}</div>
            <div className="text-xs font-medium mt-0.5">{sev} Severity</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-700/50 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === tab ? 'border-blue-400 text-blue-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
          >
            {tab}
            <span className="ml-2 text-xs bg-slate-700 px-1.5 py-0.5 rounded-full">{tabData[tab].length}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <DataTable
            columns={activeTab === 'Approved for Billing' ? approvedColumns : exceptionColumns}
            data={tabData[activeTab]}
            pageSize={8}
            emptyMessage="No records in this category."
          />
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Exception Type Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Count of each exception type across all records</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={typeChart} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 9 }} width={90} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[0, 3, 3, 0]} name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
