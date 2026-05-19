'use client';
import { useState, useEffect } from 'react';
import { Radio, Plus, CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { INITIAL_CAMPAIGNS } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatDateTime, relativeTime, generateCampaignNo } from '@/lib/utils';
import type { ReadCampaign } from '@/types';

const SCOPE_OPTIONS = ['National', 'Company', 'Governorate', 'Branch', 'Feeder'];
const READ_TYPES = ['Instant Register Read', 'Daily Consumption', 'Load Profile', 'Billing Cycle Read', 'Event Log Read'];
const EXEC_MODES = ['Immediate', 'Scheduled', 'Retry Failed Meters'];
const ALL_GOVS = DISTRIBUTION_COMPANIES.flatMap(c => c.governorates);

export default function CampaignsPage() {
  const { success, info, error } = useToast();
  const [campaigns, setCampaigns] = useState<ReadCampaign[]>(INITIAL_CAMPAIGNS);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [scopeType, setScopeType] = useState('National');
  const [scopeValue, setScopeValue] = useState('');
  const [readType, setReadType] = useState('Billing Cycle Read');
  const [execMode, setExecMode] = useState('Immediate');
  const [launching, setLaunching] = useState(false);

  // Simulate active campaign progress
  useEffect(() => {
    const timer = setInterval(() => {
      setCampaigns(prev => prev.map(c => {
        if (c.status !== 'In Progress') return c;
        const step = Math.min(Math.floor(Math.random() * 300), c.queued);
        return { ...c, queued: Math.max(0, c.queued - step), completed: Math.min(c.total, c.completed + step) };
      }));
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  function launchCampaign() {
    setLaunching(true);
    const scopeLabel = scopeType === 'National' ? 'National' : scopeValue || scopeType;
    const total = scopeType === 'National' ? 98687 : Math.floor(Math.random() * 20000 + 5000);
    const newCampaign: ReadCampaign = {
      id: `C-${Date.now()}`,
      campaignNo: generateCampaignNo(),
      scope: scopeLabel,
      readType,
      executionMode: execMode,
      status: 'In Progress',
      queued: total,
      completed: 0,
      failed: 0,
      retrying: 0,
      total,
      startedAt: new Date().toISOString(),
      estimatedTimeRemaining: '~18m',
      createdBy: 'Ministry.Operator',
    };
    setTimeout(() => {
      setCampaigns(prev => [newCampaign, ...prev]);
      setLaunching(false);
      setShowWizard(false);
      setWizardStep(1);
      setScopeType('National');
      setScopeValue('');
      setReadType('Billing Cycle Read');
      setExecMode('Immediate');
      success('Campaign Launched', `${newCampaign.campaignNo} — ${newCampaign.readType}`);
    }, 1200);
  }

  const active = campaigns.filter(c => c.status === 'In Progress').length;
  const completedToday = campaigns.filter(c => c.status === 'Completed').reduce((s, c) => s + c.completed, 0);
  const avgSuccess = campaigns.filter(c => c.total > 0).reduce((s, c) => s + (c.completed / c.total * 100), 0) / campaigns.length;
  const failedRetry = campaigns.reduce((s, c) => s + c.failed, 0);

  const columns = [
    { key: 'campaignNo', header: 'Campaign No.', render: (c: ReadCampaign) => <span className="font-mono text-xs text-blue-300">{c.campaignNo}</span> },
    { key: 'scope', header: 'Scope', render: (c: ReadCampaign) => <span className="text-xs font-medium text-white">{c.scope}</span> },
    { key: 'readType', header: 'Read Type', render: (c: ReadCampaign) => <span className="text-xs text-slate-300">{c.readType}</span> },
    { key: 'executionMode', header: 'Mode', render: (c: ReadCampaign) => <Badge>{c.executionMode}</Badge> },
    {
      key: 'status', header: 'Status',
      render: (c: ReadCampaign) => <Badge variant="status">{c.status}</Badge>,
    },
    {
      key: 'progress', header: 'Progress',
      render: (c: ReadCampaign) => {
        const pct = c.total > 0 ? Math.round(c.completed / c.total * 100) : 0;
        return (
          <div className="flex items-center gap-2 min-w-28">
            <div className="flex-1 bg-slate-700 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full transition-all ${c.status === 'Failed' ? 'bg-red-400' : c.status === 'Partial' ? 'bg-amber-400' : 'bg-blue-400'}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-slate-400 w-8 text-right">{pct}%</span>
          </div>
        );
      },
    },
    {
      key: 'counts', header: 'Q / Done / Failed',
      render: (c: ReadCampaign) => (
        <span className="text-xs font-mono text-slate-400">
          <span className="text-blue-400">{c.queued.toLocaleString()}</span> / <span className="text-emerald-400">{c.completed.toLocaleString()}</span> / <span className="text-red-400">{c.failed.toLocaleString()}</span>
        </span>
      ),
    },
    { key: 'createdBy', header: 'Created By', render: (c: ReadCampaign) => <span className="text-xs text-slate-400">{c.createdBy}</span> },
    { key: 'startedAt', header: 'Started At', render: (c: ReadCampaign) => <span className="text-xs text-slate-400">{relativeTime(c.startedAt)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (c: ReadCampaign) => (
        <div className="flex gap-1">
          {c.status === 'In Progress' && (
            <Button variant="warning" size="sm" onClick={() => { setCampaigns(prev => prev.map(x => x.id === c.id ? { ...x, status: 'Completed' } : x)); info('Stopped', `Campaign ${c.campaignNo} stopped`); }}>Stop</Button>
          )}
          {(c.status === 'Partial' || c.failed > 0) && (
            <Button variant="secondary" size="sm" onClick={() => info('Retry', `Retrying ${c.failed} failed meters`)}>Retry</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Read Campaigns" description="Manage and monitor meter reading campaigns across the national network" icon={Radio} iconColor="text-purple-400">
        <Button variant="primary" icon={Plus} onClick={() => { setShowWizard(true); setWizardStep(1); }}>New Read Campaign</Button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Active Campaigns" value={active} icon={RefreshCw} iconColor="text-blue-400" subtitle="Currently executing" />
        <KpiCard title="Reads Completed Today" value={completedToday} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Successfully read meters" />
        <KpiCard title="Avg Success Rate" value={`${avgSuccess.toFixed(1)}%`} icon={Radio} iconColor="text-purple-400" subtitle="Across all campaigns" animate={false} />
        <KpiCard title="Failed — Needs Retry" value={failedRetry} icon={AlertCircle} iconColor="text-red-400" subtitle="Meters with read failures" />
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <DataTable columns={columns} data={campaigns} pageSize={10} />
      </div>

      {/* Campaign Wizard */}
      <Modal open={showWizard} onClose={() => { setShowWizard(false); setWizardStep(1); }} title="New Read Campaign" subtitle={`Step ${wizardStep} of 4`} size="lg">
        <div className="space-y-5">
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${s < wizardStep ? 'bg-emerald-500 border-emerald-500 text-white' : s === wizardStep ? 'border-blue-400 text-blue-400' : 'border-slate-600 text-slate-600'}`}>
                  {s < wizardStep ? '✓' : s}
                </div>
                {s < 4 && <div className={`h-0.5 w-8 ${s < wizardStep ? 'bg-emerald-500' : 'bg-slate-700'}`} />}
              </div>
            ))}
          </div>

          {wizardStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 1: Select Scope</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SCOPE_OPTIONS.map(s => (
                  <button key={s} onClick={() => setScopeType(s)} className={`p-3 rounded-lg border text-sm font-medium transition-all ${scopeType === s ? 'border-blue-500 bg-blue-500/10 text-blue-300' : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'}`}>
                    {s}
                  </button>
                ))}
              </div>
              {scopeType === 'Company' && (
                <Select label="Select Company" options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.name }))} placeholder="Choose company..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {scopeType === 'Governorate' && (
                <Select label="Select Governorate" options={ALL_GOVS.map(g => ({ value: g, label: g }))} placeholder="Choose governorate..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {(scopeType === 'Branch' || scopeType === 'Feeder') && (
                <div className="bg-slate-800 rounded-lg p-3 text-xs text-slate-400">Select a {scopeType.toLowerCase()} identifier to limit the campaign scope.</div>
              )}
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 2: Read Type</h3>
              <div className="space-y-2">
                {READ_TYPES.map(rt => (
                  <label key={rt} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${readType === rt ? 'border-blue-500 bg-blue-500/10' : 'border-slate-700 hover:border-slate-600'}`}>
                    <input type="radio" checked={readType === rt} onChange={() => setReadType(rt)} className="text-blue-500" />
                    <div>
                      <div className="text-sm font-medium text-white">{rt}</div>
                      <div className="text-xs text-slate-500">
                        {rt === 'Instant Register Read' && 'Read current meter register values immediately'}
                        {rt === 'Daily Consumption' && 'Retrieve 24-hour interval consumption data'}
                        {rt === 'Load Profile' && 'Pull 15-minute load profile data from meter memory'}
                        {rt === 'Billing Cycle Read' && 'Capture end-of-cycle billing determinant registers'}
                        {rt === 'Event Log Read' && 'Retrieve meter event log and tamper records'}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 3: Execution Mode</h3>
              <div className="space-y-2">
                {EXEC_MODES.map(em => (
                  <label key={em} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${execMode === em ? 'border-blue-500 bg-blue-500/10' : 'border-slate-700 hover:border-slate-600'}`}>
                    <input type="radio" checked={execMode === em} onChange={() => setExecMode(em)} className="text-blue-500" />
                    <div>
                      <div className="text-sm font-medium text-white">{em}</div>
                      <div className="text-xs text-slate-500">
                        {em === 'Immediate' && 'Start reading all meters in scope right now'}
                        {em === 'Scheduled' && 'Schedule campaign for off-peak hours (02:00–05:00)'}
                        {em === 'Retry Failed Meters' && 'Only re-read meters that failed in the last campaign'}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 4: Review & Launch</h3>
              <div className="bg-slate-800 rounded-lg border border-slate-700/50 divide-y divide-slate-700/30">
                {[
                  { label: 'Scope', value: scopeType === 'National' ? 'National (all 98,687 meters)' : `${scopeType}: ${scopeValue || 'All'}` },
                  { label: 'Read Type', value: readType },
                  { label: 'Execution Mode', value: execMode },
                  { label: 'Requested By', value: 'Ministry.Operator' },
                  { label: 'Priority', value: 'Normal' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-white font-medium">{value}</span>
                  </div>
                ))}
              </div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-300">
                This campaign will be logged in the audit trail. All actions are recorded under Ministry.Operator.
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => { if (wizardStep === 1) { setShowWizard(false); } else setWizardStep(s => s - 1); }}>
              {wizardStep === 1 ? 'Cancel' : '← Back'}
            </Button>
            {wizardStep < 4 ? (
              <Button variant="primary" onClick={() => setWizardStep(s => s + 1)}>Continue →</Button>
            ) : (
              <Button variant="primary" loading={launching} onClick={launchCampaign}>
                {launching ? 'Launching...' : 'Launch Campaign'}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
