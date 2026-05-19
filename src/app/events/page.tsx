'use client';
import { useState, useMemo } from 'react';
import { Bell, AlertTriangle, CheckCircle, Eye, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { EVENTS_ALARMS } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatDateTime, relativeTime } from '@/lib/utils';
import type { EventAlarm } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const EVENT_TYPES = ['Power Outage', 'Power Restore', 'Cover Open', 'Terminal Cover Open', 'Magnetic Field', 'Reverse Current', 'Over Voltage', 'Under Voltage', 'Over Load', 'Communication Lost', 'Relay Operation Failed', 'Clock Drift'];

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

export default function EventsPage() {
  const { success, info, warning } = useToast();
  const [events, setEvents] = useState<EventAlarm[]>(EVENTS_ALARMS);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => events.filter(e => {
    if (severityFilter && e.severity !== severityFilter) return false;
    if (statusFilter && e.status !== statusFilter) return false;
    if (companyFilter && !e.company.includes(companyFilter)) return false;
    if (typeFilter && e.type !== typeFilter) return false;
    if (search && !e.eventNo.includes(search) && !e.meterNo.includes(search) && !e.type.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [events, severityFilter, statusFilter, companyFilter, typeFilter, search]);

  const activeAlarms = events.filter(e => e.status === 'Active').length;
  const critical = events.filter(e => e.severity === 'Critical' && e.status === 'Active').length;
  const acknowledged = events.filter(e => e.status === 'Acknowledged').length;
  const resolved = events.filter(e => e.status === 'Resolved').length;

  function updateStatus(id: string, status: EventAlarm['status'], acknowledgedBy?: string) {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, status, acknowledgedBy } : e));
  }

  // Severity chart
  const severityChart = useMemo(() => {
    const map: Record<string, number> = { Critical: 0, High: 0, Medium: 0, Low: 0, Info: 0 };
    events.forEach(e => { map[e.severity] = (map[e.severity] ?? 0) + 1; });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [events]);

  // Type chart
  const typeChart = useMemo(() => {
    const map: Record<string, number> = {};
    events.forEach(e => { map[e.type] = (map[e.type] ?? 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name: name.split(' ').slice(0, 2).join(' '), count }));
  }, [events]);

  const columns = [
    { key: 'eventNo', header: 'Event No.', render: (e: EventAlarm) => <span className="font-mono text-xs text-blue-300">{e.eventNo}</span> },
    { key: 'type', header: 'Type', render: (e: EventAlarm) => <span className="text-xs font-medium text-white">{e.type}</span> },
    { key: 'severity', header: 'Severity', render: (e: EventAlarm) => <Badge variant="severity">{e.severity}</Badge> },
    { key: 'meterNo', header: 'Meter No.', render: (e: EventAlarm) => <span className="font-mono text-xs text-slate-400">{e.meterNo}</span> },
    { key: 'governorate', header: 'Governorate', render: (e: EventAlarm) => <span className="text-xs text-slate-300">{e.governorate}</span> },
    { key: 'company', header: 'Company', render: (e: EventAlarm) => <span className="text-xs text-slate-400">{e.company.replace(' Distribution Company', ' DC')}</span> },
    { key: 'feeder', header: 'Feeder', render: (e: EventAlarm) => <span className="font-mono text-xs text-slate-500">{e.feeder}</span> },
    { key: 'detectedAt', header: 'Detected', render: (e: EventAlarm) => <span className="text-xs text-slate-400">{relativeTime(e.detectedAt)}</span> },
    { key: 'status', header: 'Status', render: (e: EventAlarm) => <Badge variant="status">{e.status}</Badge> },
    { key: 'source', header: 'Source', render: (e: EventAlarm) => <span className="text-xs text-slate-500">{e.source}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (e: EventAlarm) => (
        <div className="flex gap-1">
          {e.status === 'Active' && (
            <Button variant="secondary" size="sm" onClick={() => { updateStatus(e.id, 'Acknowledged', 'Ministry.Operator'); info('Acknowledged', `${e.eventNo} acknowledged`); }}>Ack</Button>
          )}
          {(e.status === 'Active' || e.status === 'Acknowledged') && (
            <Button variant="ghost" size="sm" onClick={() => success('Work Order', `WO created for ${e.eventNo}`)}>WO</Button>
          )}
          {e.status !== 'Resolved' && (
            <Button variant="success" size="sm" onClick={() => { updateStatus(e.id, 'Resolved'); success('Resolved', `${e.eventNo} resolved`); }}>Resolve</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Events & Alarms" description="Real-time meter event monitoring and alarm management across the national network" icon={Bell} iconColor="text-amber-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Active Alarms" value={activeAlarms} icon={Bell} iconColor="text-amber-400" subtitle="Requiring attention" />
        <KpiCard title="Critical" value={critical} icon={AlertTriangle} iconColor="text-red-400" subtitle="Highest priority active" />
        <KpiCard title="Acknowledged" value={acknowledged} icon={Eye} iconColor="text-blue-400" subtitle="Under monitoring" />
        <KpiCard title="Resolved" value={resolved} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Closed this period" />
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select options={['Critical', 'High', 'Medium', 'Low', 'Info'].map(s => ({ value: s, label: s }))} placeholder="All Severities" value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="w-36" />
        <Select options={['Active', 'Acknowledged', 'Resolved', 'Closed'].map(s => ({ value: s, label: s }))} placeholder="All Statuses" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-36" />
        <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.shortName }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-44" />
        <Select options={EVENT_TYPES.map(t => ({ value: t, label: t }))} placeholder="All Event Types" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-48" />
        <Input placeholder="Search event no., meter, type..." value={search} onChange={e => setSearch(e.target.value)} className="w-56" />
        {(severityFilter || statusFilter || companyFilter || typeFilter || search) && (
          <Button variant="ghost" size="sm" onClick={() => { setSeverityFilter(''); setStatusFilter(''); setCompanyFilter(''); setTypeFilter(''); setSearch(''); }}>Clear</Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Event Log</h3>
            <span className="text-xs text-slate-500">{filtered.length} events</span>
          </div>
          <DataTable columns={columns} data={filtered} pageSize={10} />
        </div>

        <div className="space-y-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Severity Distribution</h3>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={severityChart} margin={{ top: 0, right: 5, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#f59e0b" radius={[2, 2, 0, 0]} name="Events" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Top Event Types</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={typeChart} layout="vertical" margin={{ top: 0, right: 10, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 9 }} />
                <YAxis dataKey="name" type="category" tick={{ fill: '#94a3b8', fontSize: 9 }} width={80} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 3, 3, 0]} name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
