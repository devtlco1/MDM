'use client';
import { useState, useMemo } from 'react';
import { Server, RefreshCw, Wifi, AlertTriangle, Activity, CheckCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { useToast } from '@/components/ui/toast';
import { HES_GATEWAYS } from '@/data';
import { formatNumber, formatDateTime, relativeTime, seededRandom } from '@/lib/utils';
import type { HesGateway } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

// Simulated sync logs
const SYNC_LOG = Array.from({ length: 10 }, (_, i) => {
  const seed = i * 31 + 7;
  const gw = HES_GATEWAYS[Math.floor(seededRandom(seed) * HES_GATEWAYS.length)];
  const reads = Math.floor(seededRandom(seed + 1) * 5000 + 1000);
  return {
    id: `LOG-${i + 1}`,
    gateway: gw.name,
    timestamp: new Date(Date.now() - seededRandom(seed + 2) * 3600000 * 6).toISOString(),
    readsSynced: reads,
    errors: Math.floor(seededRandom(seed + 3) * reads * 0.05),
    status: seededRandom(seed + 4) < 0.85 ? 'Success' : 'Partial',
  };
});

const statusStyle = (s: string) => {
  if (s === 'Connected') return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30';
  if (s === 'Degraded') return 'text-amber-400 bg-amber-400/10 border-amber-400/30';
  if (s === 'Maintenance') return 'text-slate-400 bg-slate-700/50 border-slate-600/30';
  return 'text-red-400 bg-red-400/10 border-red-400/30';
};

export default function HesPage() {
  const { success, error, info } = useToast();
  const [gateways, setGateways] = useState(HES_GATEWAYS);
  const [syncing, setSyncing] = useState<string | null>(null);

  function syncGateway(id: string) {
    setSyncing(id);
    setTimeout(() => {
      setSyncing(null);
      const gw = gateways.find(g => g.id === id);
      if (!gw) return;
      if (gw.status === 'Degraded') {
        error('Sync Failed', `${gw.name} is degraded — check connectivity`);
      } else if (gw.status === 'Maintenance') {
        info('Maintenance Mode', `${gw.name} is in maintenance, sync skipped`);
      } else {
        setGateways(prev => prev.map(g => g.id === id ? { ...g, lastSync: new Date().toISOString(), inboundReads: g.inboundReads + Math.floor(Math.random() * 500 + 100) } : g));
        success('Sync Complete', `${gw.name} synced successfully`);
      }
    }, 2000);
  }

  const totalConnected = gateways.reduce((s, g) => s + g.connectedMeters, 0);
  const totalInbound = gateways.reduce((s, g) => s + g.inboundReads, 0);
  const totalFailed = gateways.reduce((s, g) => s + g.failedReads, 0);
  const avgHealth = gateways.filter(g => g.apiHealth > 0).reduce((s, g) => s + g.apiHealth, 0) / gateways.filter(g => g.apiHealth > 0).length;

  const queueChartData = gateways.map(g => ({ name: g.name.split(' ')[0], queue: g.queueDepth, latency: g.averageLatency }));

  const syncLogColumns = [
    { key: 'id', header: '#', render: (l: typeof SYNC_LOG[0]) => <span className="font-mono text-xs text-slate-500">{l.id}</span> },
    { key: 'gateway', header: 'Gateway', render: (l: typeof SYNC_LOG[0]) => <span className="text-xs font-medium text-white">{l.gateway}</span> },
    { key: 'timestamp', header: 'Timestamp', render: (l: typeof SYNC_LOG[0]) => <span className="text-xs text-slate-400">{formatDateTime(l.timestamp)}</span> },
    { key: 'readsSynced', header: 'Reads Synced', render: (l: typeof SYNC_LOG[0]) => <span className="font-medium text-emerald-400">{formatNumber(l.readsSynced)}</span> },
    { key: 'errors', header: 'Errors', render: (l: typeof SYNC_LOG[0]) => <span className={l.errors > 0 ? 'text-red-400' : 'text-slate-500'}>{l.errors}</span> },
    { key: 'status', header: 'Status', render: (l: typeof SYNC_LOG[0]) => <Badge variant="status">{l.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="HES Gateway Management" description="Monitor Head End System gateways, sync status and meter connectivity" icon={Server} iconColor="text-blue-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Connected Meters" value={totalConnected} icon={Wifi} iconColor="text-emerald-400" subtitle="Across all HES gateways" />
        <KpiCard title="Total Inbound Reads" value={totalInbound} icon={Activity} iconColor="text-blue-400" subtitle="Today's read volume" />
        <KpiCard title="Total Failed Reads" value={totalFailed} icon={AlertTriangle} iconColor="text-red-400" subtitle="Requiring investigation" />
        <KpiCard title="Avg API Health" value={`${avgHealth.toFixed(1)}%`} icon={CheckCircle} iconColor="text-teal-400" subtitle="Gateway health score" animate={false} />
      </div>

      {/* Gateway Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {gateways.map(gw => (
          <div key={gw.id} className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4 space-y-3 hover:border-slate-600/50 transition-colors">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  {gw.status === 'Connected' && <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
                  {gw.status === 'Degraded' && <div className="w-2 h-2 rounded-full bg-amber-400" />}
                  {gw.status === 'Maintenance' && <div className="w-2 h-2 rounded-full bg-slate-500" />}
                  {gw.status === 'Failed' && <div className="w-2 h-2 rounded-full bg-red-400" />}
                  <h3 className="text-sm font-semibold text-white">{gw.name}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{gw.vendor}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded border font-medium ${statusStyle(gw.status)}`}>{gw.status}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-800 rounded-lg p-2">
                <div className="text-base font-bold text-white">{formatNumber(gw.connectedMeters)}</div>
                <div className="text-xs text-slate-500">Meters</div>
              </div>
              <div className="bg-slate-800 rounded-lg p-2">
                <div className="text-base font-bold text-emerald-400">{formatNumber(gw.inboundReads)}</div>
                <div className="text-xs text-slate-500">Reads</div>
              </div>
              <div className="bg-slate-800 rounded-lg p-2">
                <div className="text-base font-bold text-red-400">{formatNumber(gw.failedReads)}</div>
                <div className="text-xs text-slate-500">Failed</div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              {gw.averageLatency > 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Avg Latency</span>
                  <span className={gw.averageLatency > 500 ? 'text-amber-400' : 'text-white'}>{gw.averageLatency}ms</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Queue Depth</span>
                <span className={gw.queueDepth > 1000 ? 'text-red-400' : 'text-white'}>{gw.queueDepth.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Protocol</span>
                <span className="text-white">{gw.protocol}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Region</span>
                <span className="text-white text-right max-w-32 truncate" title={gw.region}>{gw.region}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Last Sync</span>
                <span className="text-white">{relativeTime(gw.lastSync)}</span>
              </div>
            </div>

            {gw.apiHealth > 0 && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">API Health</span>
                  <span className={gw.apiHealth >= 95 ? 'text-emerald-400' : gw.apiHealth >= 80 ? 'text-amber-400' : 'text-red-400'}>{gw.apiHealth}%</span>
                </div>
                <div className="bg-slate-700 rounded-full h-1.5">
                  <div className={`h-1.5 rounded-full ${gw.apiHealth >= 95 ? 'bg-emerald-400' : gw.apiHealth >= 80 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${gw.apiHealth}%` }} />
                </div>
              </div>
            )}

            <Button
              variant={gw.status === 'Connected' ? 'secondary' : 'ghost'}
              size="sm"
              icon={RefreshCw}
              loading={syncing === gw.id}
              onClick={() => syncGateway(gw.id)}
              className="w-full"
            >
              Sync Now
            </Button>
          </div>
        ))}
      </div>

      {/* Queue depth chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Queue Depth by Gateway</h3>
          <p className="text-xs text-slate-500 mb-4">Current pending reads in each HES queue</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={queueChartData} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="queue" fill="#3b82f6" radius={[2, 2, 0, 0]} name="Queue Depth" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Recent Sync Log</h3>
          <DataTable columns={syncLogColumns} data={SYNC_LOG} pageSize={10} />
        </div>
      </div>
    </div>
  );
}
