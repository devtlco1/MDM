'use client';
import { useState, useMemo } from 'react';
import { Gauge, Wifi, WifiOff, ShieldAlert, ChevronDown, RefreshCw, Plug, PlugZap, Radio, ClipboardList, BarChart2, Calendar, Bell } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { generateMeterPool } from '@/data/meters';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatNumber, formatDateTime, relativeTime, seededRandom } from '@/lib/utils';
import type { RelayStatus, SmartMeter } from '@/types';

const READ_STEPS = ['Queued', 'Contacting HES', 'Meter Responded', 'Validating', 'Completed'];

function ActionMenu({
  meter,
  onReadNow,
  onRelayChange,
}: {
  meter: SmartMeter;
  onReadNow: () => void;
  onRelayChange: (meterId: string, connected: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const { info, success } = useToast();
  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen(o => !o)} iconRight={ChevronDown}>Actions</Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 z-20 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-48 py-1">
            {[
              { label: 'Read Now', icon: RefreshCw, action: () => { setOpen(false); onReadNow(); } },
              { label: 'Load Profile', icon: BarChart2, action: () => { setOpen(false); info('Load Profile Requested', `15-minute interval load profile queued for ${meter.meterNo}`); } },
              { label: 'Remote Connect', icon: Plug, action: () => { setOpen(false); onRelayChange(meter.id, true); success('Relay Connected', `${meter.meterNo} — supply restored`); } },
              { label: 'Remote Disconnect', icon: PlugZap, action: () => { setOpen(false); onRelayChange(meter.id, false); info('Relay Disconnected', `${meter.meterNo} — supply disconnected`); } },
              { label: 'Ping Meter', icon: Radio, action: () => { setOpen(false); success('Ping Sent', `Signal quality check sent to ${meter.meterNo} — response expected in 5s`); } },
              { label: 'View Events', icon: Bell, action: () => { setOpen(false); info('Events', `Loading event log for ${meter.meterNo} — ${Math.floor(Math.random() * 40) + 5} events found`); } },
              { label: 'Open Work Order', icon: ClipboardList, action: () => { setOpen(false); success('Work Order Created', `WO-${String(Date.now()).slice(-6)} created for ${meter.meterNo}`); } },
            ].map(item => (
              <button key={item.label} onClick={item.action} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
                <item.icon size={12} />
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function MetersPage() {
  const { success, info } = useToast();
  const [meters, setMeters] = useState<SmartMeter[]>(() => [...generateMeterPool()]);
  const [companyFilter, setCompanyFilter] = useState('');
  const [govFilter, setGovFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [commFilter, setCommFilter] = useState('');
  const [tamperFilter, setTamperFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedMeter, setSelectedMeter] = useState<SmartMeter | null>(null);
  const [readStep, setReadStep] = useState(-1);
  const [readResult, setReadResult] = useState<Record<string, string> | null>(null);
  const [checkedParams, setCheckedParams] = useState<string[]>(['Active Energy Import', 'Voltage/Current', 'Relay Status']);

  const govOptions = useMemo(() => {
    const company = DISTRIBUTION_COMPANIES.find(c => c.id === companyFilter);
    const govs = company ? company.governorates : DISTRIBUTION_COMPANIES.flatMap(c => c.governorates);
    return [...new Set(govs)].map(g => ({ value: g, label: g }));
  }, [companyFilter]);

  const setRelayStatus = (meterId: string, connected: boolean) => {
    const relayStatus: RelayStatus = connected ? 'Connected' : 'Disconnected';
    setMeters(prev => prev.map(m => (m.id === meterId ? { ...m, relayStatus } : m)));
  };

  const filtered = useMemo(() => meters.filter(m => {
    if (companyFilter && m.companyId !== companyFilter) return false;
    if (govFilter && m.governorate !== govFilter) return false;
    if (statusFilter && m.relayStatus !== statusFilter) return false;
    if (commFilter && m.communicationStatus !== commFilter) return false;
    if (tamperFilter && m.tamperStatus !== tamperFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!m.meterNo.toLowerCase().includes(s) && !m.customerAccountNo.toLowerCase().includes(s) && !m.customerName.toLowerCase().includes(s)) return false;
    }
    return true;
  }), [meters, companyFilter, govFilter, statusFilter, commFilter, tamperFilter, search]);

  const online = meters.filter(m => m.communicationStatus === 'Online').length;
  const offline = meters.filter(m => m.communicationStatus === 'Offline').length;
  const tamper = meters.filter(m => m.tamperStatus !== 'Clear').length;
  const connected = meters.filter(m => m.relayStatus === 'Connected').length;

  function startRead() {
    setReadStep(0);
    setReadResult(null);
    const runStep = (step: number) => {
      if (step >= READ_STEPS.length) {
        const seed = Date.now() % 1000;
        setReadResult({
          'Active Energy Import': `${(seededRandom(seed) * 50000 + 10000).toFixed(1)} kWh`,
          Voltage: `${(seededRandom(seed + 1) * 20 + 220).toFixed(1)} V`,
          Current: `${(seededRandom(seed + 2) * 40 + 5).toFixed(2)} A`,
          'Relay Status': selectedMeter?.relayStatus ?? 'Unknown',
          'Signal Quality': `${Math.floor(seededRandom(seed + 3) * 40 + 60)}%`,
          Timestamp: new Date().toISOString(),
        });
        return;
      }
      setTimeout(() => { setReadStep(step); runStep(step + 1); }, 800);
    };
    runStep(0);
  }

  const columns = [
    { key: 'meterNo', header: 'Meter No.', render: (m: SmartMeter) => <span className="font-mono text-xs text-blue-300">{m.meterNo}</span> },
    { key: 'customerAccountNo', header: 'Account No.', render: (m: SmartMeter) => <span className="font-mono text-xs">{m.customerAccountNo}</span> },
    { key: 'governorate', header: 'Governorate', render: (m: SmartMeter) => <span className="text-xs">{m.governorate}</span> },
    { key: 'feeder', header: 'Feeder', render: (m: SmartMeter) => <span className="font-mono text-xs text-slate-400">{m.feeder}</span> },
    { key: 'transformer', header: 'Transformer', render: (m: SmartMeter) => <span className="font-mono text-xs text-slate-400">{m.transformer}</span> },
    { key: 'lastReadingKwh', header: 'Last Reading', render: (m: SmartMeter) => <span className="font-medium">{formatNumber(m.lastReadingKwh)} kWh</span> },
    { key: 'lastSeen', header: 'Last Seen', render: (m: SmartMeter) => <span className="text-xs text-slate-400">{relativeTime(m.lastSeen)}</span> },
    {
      key: 'relayStatus', header: 'Relay',
      render: (m: SmartMeter) => (
        <Badge variant="status" className={m.relayStatus === 'Connected' ? '!text-emerald-400 !bg-emerald-400/10 !border-emerald-400/25' : '!text-red-400 !bg-red-400/10 !border-red-400/25'}>
          {m.relayStatus}
        </Badge>
      ),
    },
    {
      key: 'communicationStatus', header: 'Comm. Status',
      render: (m: SmartMeter) => <Badge variant="status">{m.communicationStatus}</Badge>,
    },
    {
      key: 'actions', header: 'Actions',
      render: (m: SmartMeter) => (
        <ActionMenu
          meter={m}
          onReadNow={() => { setSelectedMeter(m); setReadStep(-1); setReadResult(null); }}
          onRelayChange={setRelayStatus}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Meter Operations" description="57 smart meters across Baghdad, Najaf, Wasit (Kut), Nineveh, and Maysan (Amarah)" icon={Gauge} iconColor="text-blue-400" />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiCard title="Total Displayed" value={filtered.length} icon={Gauge} iconColor="text-blue-400" subtitle={`of ${meters.length} in pool`} />
        <KpiCard title="Relay Connected" value={connected} icon={Plug} iconColor="text-emerald-400" subtitle="Supply on" />
        <KpiCard title="Online" value={online} icon={Wifi} iconColor="text-emerald-400" subtitle="Communicating now" />
        <KpiCard title="Offline" value={offline} icon={WifiOff} iconColor="text-red-400" subtitle="Not responding" />
        <KpiCard title="Tamper Cases" value={tamper} icon={ShieldAlert} iconColor="text-amber-400" subtitle="Suspected + confirmed" />
      </div>

      {/* Filters */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3">
        <div className="flex flex-wrap gap-2">
          <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.id, label: c.shortName }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-full sm:w-44" />
          <Select options={govOptions} placeholder="All Governorates" value={govFilter} onChange={e => setGovFilter(e.target.value)} className="w-full sm:w-40" />
          <Select options={[{ value: 'Connected', label: 'Connected' }, { value: 'Disconnected', label: 'Disconnected' }]} placeholder="Relay Status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-full sm:w-36" />
          <Select options={[{ value: 'Online', label: 'Online' }, { value: 'Offline', label: 'Offline' }, { value: 'Intermittent', label: 'Intermittent' }]} placeholder="Comm. Status" value={commFilter} onChange={e => setCommFilter(e.target.value)} className="w-full sm:w-36" />
          <Select options={[{ value: 'Clear', label: 'Clear' }, { value: 'Suspected', label: 'Suspected' }, { value: 'Confirmed', label: 'Confirmed' }]} placeholder="Tamper Status" value={tamperFilter} onChange={e => setTamperFilter(e.target.value)} className="w-full sm:w-36" />
          <Input placeholder="Search meter no., account, name..." value={search} onChange={e => setSearch(e.target.value)} className="w-full sm:flex-1 sm:min-w-[200px]" />
          {(companyFilter || govFilter || statusFilter || commFilter || tamperFilter || search) && (
            <Button variant="ghost" size="sm" onClick={() => { setCompanyFilter(''); setGovFilter(''); setStatusFilter(''); setCommFilter(''); setTamperFilter(''); setSearch(''); }}>Clear</Button>
          )}
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <DataTable columns={columns} data={filtered} pageSize={12} />
      </div>

      {/* Read Now Modal */}
      <Modal open={!!selectedMeter} onClose={() => { setSelectedMeter(null); setReadStep(-1); setReadResult(null); }} title="Instant Meter Read Request" subtitle={selectedMeter?.meterNo} size="md">
        {selectedMeter && (
          <div className="space-y-4">
            {readStep === -1 && (
              <>
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">Select Parameters to Read</div>
                  <div className="space-y-2">
                    {['Active Energy Import', 'Active Energy Export', 'Voltage/Current', 'Relay Status', 'Event Log'].map(param => (
                      <label key={param} className="flex items-center gap-2 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={checkedParams.includes(param)}
                          onChange={e => setCheckedParams(prev => e.target.checked ? [...prev, param] : prev.filter(p => p !== param))}
                          className="rounded border-slate-600 bg-slate-700 text-blue-500"
                        />
                        <span className="text-sm text-slate-300 group-hover:text-white transition-colors">{param}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="bg-slate-800 rounded-lg p-3 text-xs text-slate-400">
                  <div className="font-medium text-slate-300 mb-1">Meter Details</div>
                  <div className="grid grid-cols-2 gap-1">
                    <span>Meter No:</span><span className="text-white font-mono">{selectedMeter.meterNo}</span>
                    <span>Type:</span><span className="text-white">{selectedMeter.meterType}</span>
                    <span>Manufacturer:</span><span className="text-white">{selectedMeter.manufacturer}</span>
                    <span>Comm. Type:</span><span className="text-white">{selectedMeter.communicationType}</span>
                  </div>
                </div>
                <Button variant="primary" onClick={startRead} disabled={checkedParams.length === 0} className="w-full">Send Read Request</Button>
              </>
            )}

            {readStep >= 0 && !readResult && (
              <div className="space-y-3">
                <div className="text-xs text-slate-400 font-medium mb-3">Reading in progress...</div>
                {READ_STEPS.map((step, i) => (
                  <div key={step} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${i < readStep ? 'bg-emerald-500 border-emerald-500' : i === readStep ? 'border-blue-400 animate-pulse' : 'border-slate-600'}`}>
                      {i < readStep && <span className="text-white text-xs">✓</span>}
                      {i === readStep && <div className="w-2 h-2 rounded-full bg-blue-400" />}
                    </div>
                    <span className={`text-sm ${i < readStep ? 'text-emerald-400' : i === readStep ? 'text-blue-300 font-medium' : 'text-slate-600'}`}>{step}</span>
                  </div>
                ))}
              </div>
            )}

            {readResult && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-sm font-medium">Read Completed Successfully</span>
                </div>
                <div className="bg-slate-800 rounded-lg border border-slate-700/50 divide-y divide-slate-700/30">
                  {Object.entries(readResult).map(([k, v]) => (
                    <div key={k} className="flex justify-between px-3 py-2 text-xs">
                      <span className="text-slate-400">{k}</span>
                      <span className="text-white font-medium font-mono">{k === 'Timestamp' ? formatDateTime(v) : v}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => { setSelectedMeter(null); setReadStep(-1); setReadResult(null); }}>Close</Button>
                  <Button variant="success" size="sm" className="flex-1" onClick={() => success('Saved', 'Read result saved to meter history')}>Save to History</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
