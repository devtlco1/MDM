'use client';
import { useState } from 'react';
import { Puzzle, RefreshCw, CheckCircle, AlertTriangle, XCircle, Eye } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { INTEGRATION_SYSTEMS } from '@/data';
import { formatDateTime, relativeTime, seededRandom } from '@/lib/utils';
import type { IntegrationSystem } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

// Simulated log entries
const generateLog = (system: IntegrationSystem) => Array.from({ length: 5 }, (_, i) => {
  const seed = i * 41 + system.id.length * 7;
  const ok = seededRandom(seed) > 0.15;
  return {
    id: `L${i}`,
    timestamp: new Date(Date.now() - seededRandom(seed + 1) * 3600000 * 12).toISOString(),
    event: ok ? 'Sync Completed' : 'Connection Timeout',
    status: ok ? 'Success' : 'Failed',
    records: ok ? Math.floor(seededRandom(seed + 2) * 2000 + 100) : 0,
    duration: `${Math.floor(seededRandom(seed + 3) * 5000 + 200)}ms`,
  };
});

// Architecture flow nodes
const ARCH_NODES = [
  { id: 'mdms', label: 'MDMS Core', role: 'center', color: 'blue' },
  { id: 'billing', label: 'Billing / CIS', role: 'spoke', color: 'teal' },
  { id: 'erp', label: 'ERP System', role: 'spoke', color: 'purple' },
  { id: 'gis', label: 'GIS Platform', role: 'spoke', color: 'green' },
  { id: 'payment', label: 'Payment Gateway', role: 'spoke', color: 'emerald' },
  { id: 'portal', label: 'Customer Portal', role: 'spoke', color: 'cyan' },
  { id: 'mobile', label: 'Mobile Workforce', role: 'spoke', color: 'indigo' },
  { id: 'ndc', label: 'Nat. Data Center', role: 'spoke', color: 'slate' },
  { id: 'sms', label: 'SMS Gateway', role: 'spoke', color: 'amber' },
  { id: 'exec', label: 'Exec. Dashboard', role: 'spoke', color: 'pink' },
];

const nodeColor: Record<string, string> = {
  blue: 'border-blue-500 bg-blue-500/20 text-blue-300',
  teal: 'border-teal-500 bg-teal-500/10 text-teal-300',
  purple: 'border-purple-500 bg-purple-500/10 text-purple-300',
  green: 'border-green-500 bg-green-500/10 text-green-300',
  emerald: 'border-emerald-500 bg-emerald-500/10 text-emerald-300',
  cyan: 'border-cyan-500 bg-cyan-500/10 text-cyan-300',
  indigo: 'border-indigo-500 bg-indigo-500/10 text-indigo-300',
  slate: 'border-slate-400 bg-slate-700/50 text-slate-300',
  amber: 'border-amber-500 bg-amber-500/10 text-amber-300',
  pink: 'border-pink-500 bg-pink-500/10 text-pink-300',
};

const statusForSystem = (s: string) => INTEGRATION_SYSTEMS.find(sys => sys.name.toLowerCase().includes(s.toLowerCase()))?.status ?? 'Connected';

export default function IntegrationPage() {
  const { success, error, info } = useToast();
  const [systems] = useState<IntegrationSystem[]>(INTEGRATION_SYSTEMS);
  const [testing, setTesting] = useState<string | null>(null);
  const [viewLog, setViewLog] = useState<IntegrationSystem | null>(null);

  const connected = systems.filter(s => s.status === 'Connected').length;
  const degraded = systems.filter(s => s.status === 'Degraded').length;
  const disconnected = systems.filter(s => s.status === 'Disconnected').length;
  const totalQueue = systems.reduce((s, sys) => s + sys.queue, 0);

  function testConnection(sys: IntegrationSystem) {
    setTesting(sys.id);
    setTimeout(() => {
      setTesting(null);
      if (sys.status === 'Connected') {
        success('Connection OK', `${sys.name} — ping successful, latency normal`);
      } else if (sys.status === 'Degraded') {
        error('Connection Degraded', `${sys.name} — high latency or partial failure detected`);
      } else {
        error('Connection Failed', `${sys.name} — unable to reach endpoint`);
      }
    }, 1500);
  }

  const errorRateChart = systems.map(s => ({
    name: s.name.split(' ').slice(0, 2).join(' '),
    errorRate: s.errorRate,
  }));

  const directionStyle = (d: string) => {
    if (d === 'Inbound') return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
    if (d === 'Outbound') return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
    return 'text-teal-400 bg-teal-400/10 border-teal-400/20';
  };

  const categoryStyle = (c: string) => {
    const colors: Record<string, string> = {
      Core: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
      Spatial: 'text-green-400 bg-green-400/10 border-green-400/20',
      Revenue: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
      Customer: 'text-teal-400 bg-teal-400/10 border-teal-400/20',
      Field: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
      Infrastructure: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
      Notification: 'text-pink-400 bg-pink-400/10 border-pink-400/20',
      Reporting: 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20',
    };
    return colors[c] ?? 'text-slate-400 bg-slate-700/50 border-slate-600/30';
  };

  const columns = [
    { key: 'name', header: 'System Name', render: (s: IntegrationSystem) => <span className="text-xs font-semibold text-white">{s.name}</span> },
    { key: 'category', header: 'Category', render: (s: IntegrationSystem) => <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${categoryStyle(s.category)}`}>{s.category}</span> },
    { key: 'status', header: 'Status', render: (s: IntegrationSystem) => <Badge variant="status">{s.status}</Badge> },
    { key: 'direction', header: 'Direction', render: (s: IntegrationSystem) => <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${directionStyle(s.direction)}`}>{s.direction}</span> },
    { key: 'lastSync', header: 'Last Sync', render: (s: IntegrationSystem) => <span className="text-xs text-slate-400">{relativeTime(s.lastSync)}</span> },
    { key: 'protocol', header: 'Protocol', render: (s: IntegrationSystem) => <span className="text-xs font-mono text-slate-400">{s.protocol}</span> },
    { key: 'queue', header: 'Queue', render: (s: IntegrationSystem) => <span className={s.queue > 200 ? 'text-amber-400 font-medium' : 'text-white'}>{s.queue.toLocaleString()}</span> },
    { key: 'errorRate', header: 'Error Rate', render: (s: IntegrationSystem) => <span className={s.errorRate > 2 ? 'text-red-400 font-medium' : s.errorRate > 0.5 ? 'text-amber-400' : 'text-emerald-400'}>{s.errorRate}%</span> },
    { key: 'owner', header: 'Owner', render: (s: IntegrationSystem) => <span className="text-xs text-slate-400">{s.owner}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (s: IntegrationSystem) => (
        <div className="flex gap-1">
          <Button variant="secondary" size="sm" loading={testing === s.id} onClick={() => testConnection(s)}>Test</Button>
          <Button variant="ghost" size="sm" icon={Eye} onClick={() => setViewLog(s)}>Log</Button>
        </div>
      ),
    },
  ];

  const logColumns = [
    { key: 'timestamp', header: 'Timestamp', render: (l: ReturnType<typeof generateLog>[0]) => <span className="text-xs text-slate-400">{formatDateTime(l.timestamp)}</span> },
    { key: 'event', header: 'Event', render: (l: ReturnType<typeof generateLog>[0]) => <span className="text-xs text-white">{l.event}</span> },
    { key: 'status', header: 'Status', render: (l: ReturnType<typeof generateLog>[0]) => <Badge variant="status">{l.status}</Badge> },
    { key: 'records', header: 'Records', render: (l: ReturnType<typeof generateLog>[0]) => <span className="text-xs text-slate-300">{l.records}</span> },
    { key: 'duration', header: 'Duration', render: (l: ReturnType<typeof generateLog>[0]) => <span className="font-mono text-xs text-slate-400">{l.duration}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Integration Hub" description="Monitor and manage all external system integrations and data exchange channels" icon={Puzzle} iconColor="text-purple-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Connected Systems" value={connected} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Active integrations" />
        <KpiCard title="Degraded" value={degraded} icon={AlertTriangle} iconColor="text-amber-400" subtitle="Partial connectivity" />
        <KpiCard title="Disconnected/Maint." value={disconnected + systems.filter(s => s.status === 'Maintenance').length} icon={XCircle} iconColor="text-red-400" subtitle="Offline or in maintenance" />
        <KpiCard title="Total Queue" value={totalQueue} icon={RefreshCw} iconColor="text-blue-400" subtitle="Pending messages across all" />
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <DataTable columns={columns} data={systems} pageSize={10} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Error rate chart */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Integration Error Rates</h3>
          <p className="text-xs text-slate-500 mb-4">Current error rate % per system</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={errorRateChart} margin={{ top: 5, right: 10, bottom: 20, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} angle={-30} textAnchor="end" />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="errorRate" fill="#ef4444" radius={[2, 2, 0, 0]} name="Error Rate" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Architecture overview */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Integration Architecture</h3>
          <p className="text-xs text-slate-500 mb-4">MDMS hub-and-spoke integration topology</p>
          <div className="relative flex items-center justify-center" style={{ height: 200 }}>
            {/* Center node */}
            <div className={`absolute z-10 px-3 py-2 rounded-lg border-2 text-xs font-bold text-center ${nodeColor.blue}`} style={{ width: 80, textAlign: 'center' }}>
              MDMS Core
            </div>
            {/* Spoke nodes arranged in a circle */}
            {ARCH_NODES.slice(1).map((node, i) => {
              const total = ARCH_NODES.length - 1;
              const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
              const r = 78;
              const x = Math.cos(angle) * r;
              const y = Math.sin(angle) * r;
              return (
                <div key={node.id} className={`absolute px-1.5 py-1 rounded border text-center ${nodeColor[node.color]}`}
                  style={{ width: 68, fontSize: 9, lineHeight: '1.2', left: `calc(50% + ${x}px - 34px)`, top: `calc(50% + ${y}px - 18px)` }}>
                  {node.label}
                </div>
              );
            })}
            {/* SVG lines from center */}
            <svg className="absolute inset-0" width="100%" height="100%">
              {ARCH_NODES.slice(1).map((node, i) => {
                const total = ARCH_NODES.length - 1;
                const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
                const r = 78;
                const cx = 50;
                const cy = 50;
                const ex = cx + (Math.cos(angle) * r / 2);
                const ey = cy + (Math.sin(angle) * r / 2);
                const sys = INTEGRATION_SYSTEMS.find(s => s.name.toLowerCase().includes(node.label.split(' ')[0].toLowerCase()));
                const color = !sys ? '#334155' : sys.status === 'Connected' ? '#10b981' : sys.status === 'Degraded' ? '#f59e0b' : '#475569';
                return (
                  <line key={node.id} x1={`${cx}%`} y1={`${cy}%`} x2={`${ex}%`} y2={`${ey}%`} stroke={color} strokeWidth={1} strokeDasharray={sys?.status !== 'Connected' ? '3 2' : 'none'} opacity={0.5} />
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Log modal */}
      <Modal open={!!viewLog} onClose={() => setViewLog(null)} title={`Integration Log — ${viewLog?.name}`} subtitle={viewLog?.description} size="lg">
        {viewLog && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="bg-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400 mb-0.5">Status</div>
                <Badge variant="status">{viewLog.status}</Badge>
              </div>
              <div className="bg-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400 mb-0.5">Protocol</div>
                <span className="font-mono text-white">{viewLog.protocol}</span>
              </div>
              <div className="bg-slate-800 rounded-lg p-2.5">
                <div className="text-slate-400 mb-0.5">Error Rate</div>
                <span className={viewLog.errorRate > 2 ? 'text-red-400 font-medium' : 'text-emerald-400'}>{viewLog.errorRate}%</span>
              </div>
            </div>
            <DataTable columns={logColumns} data={generateLog(viewLog)} pageSize={10} />
          </div>
        )}
      </Modal>
    </div>
  );
}
