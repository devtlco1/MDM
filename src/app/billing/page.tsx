'use client';
import { useState, useMemo } from 'react';
import {
  Receipt, CheckCircle, Clock, AlertTriangle, Upload, Download, RefreshCw,
  ChevronDown, FileText, Plus,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { BILLING_BATCHES } from '@/data';
import { exportReportHtml, exportBillingInvoice } from '@/lib/export';
import { REPORT_REGISTRY } from '@/lib/report-generator';
import { DISTRIBUTION_COMPANIES, NATIONAL_KPIS } from '@/data/companies';
import { METER_POOL } from '@/data/meters';
import { getBillingCycles, getCurrentBillingCycle } from '@/data/timeline';
import {
  type BillingScopeType,
  getMetersInScope,
  computeMeterBillingStats,
  buildBillingLineItems,
  createBillingBatch,
  resolveScopeLabel,
  generateBillingRunNo,
  aggregateBatchStats,
  nationalBillingKpisForCycle,
  ALL_FEEDERS,
  ALL_METER_OPTIONS,
  TARIFF_IQD_PER_KWH,
} from '@/lib/billing-engine';
import { formatDateTime, formatNumber, formatPercent, formatIQD } from '@/lib/utils';
import type { BillingBatch, BillingLineItem } from '@/types';

const EXPORT_STEPS = ['Preparing', 'Validating', 'Exporting', 'Completed'];
const SCOPE_OPTIONS: BillingScopeType[] = ['National', 'Company', 'Governorate', 'Feeder', 'Single Meter'];
const ALL_GOVS = DISTRIBUTION_COMPANIES.flatMap(c => c.governorates);

const BILLING_RUN_STEPS = [
  'Loading smart meter reads from MDMS',
  'Applying VEE validation rules',
  'Calculating consumption determinants',
  'Building billing batch',
  'Ready for CIS export',
];

function BillingActionMenu({
  batch,
  exporting,
  onExport,
  onDownload,
  onRecalc,
  onInvoice,
}: {
  batch: BillingBatch;
  exporting: boolean;
  onExport: () => void;
  onDownload: () => void;
  onRecalc: () => void;
  onInvoice: () => void;
}) {
  const [open, setOpen] = useState(false);
  const exported = batch.exportStatus === 'Exported';

  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen(o => !o)} iconRight={ChevronDown}>Actions</Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 z-20 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-56 py-1">
            <button
              disabled={exported || exporting}
              onClick={() => { setOpen(false); onExport(); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors disabled:opacity-40"
            >
              <Upload size={12} />
              {exported ? 'Already Exported' : 'Export to CIS'}
            </button>
            <button onClick={() => { setOpen(false); onInvoice(); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
              <FileText size={12} /> Download Invoice (HTML)
            </button>
            <button onClick={() => { setOpen(false); onDownload(); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
              <Download size={12} /> Cycle Readiness Report
            </button>
            <button onClick={() => { setOpen(false); onRecalc(); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
              <RefreshCw size={12} /> Recalculate
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function BillingPage() {
  const { success, info } = useToast();
  const [batches, setBatches] = useState<BillingBatch[]>(BILLING_BATCHES);
  const [companyFilter, setCompanyFilter] = useState('');
  const [govFilter, setGovFilter] = useState('');
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [cycleFilter, setCycleFilter] = useState(getCurrentBillingCycle());
  const billingCycles = getBillingCycles();

  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [scopeType, setScopeType] = useState<BillingScopeType>('Governorate');
  const [scopeValue, setScopeValue] = useState('');
  const [runCycle, setRunCycle] = useState(getCurrentBillingCycle());
  const [launching, setLaunching] = useState(false);
  const [runModal, setRunModal] = useState<{
    runNo: string;
    step: number;
    done: boolean;
    batch: BillingBatch;
    lineItems: BillingLineItem[];
  } | null>(null);

  const cycleBatches = useMemo(
    () => batches.filter(b => b.cycle === cycleFilter),
    [batches, cycleFilter],
  );

  const filtered = cycleBatches.filter(b => {
    if (companyFilter && !b.company.includes(companyFilter)) return false;
    if (govFilter && b.governorate !== govFilter) return false;
    return true;
  });

  const nationalKpi = useMemo(
    () => nationalBillingKpisForCycle(cycleFilter, batches),
    [cycleFilter, batches],
  );

  const tableAgg = useMemo(() => aggregateBatchStats(filtered), [filtered]);

  const previewMeters = useMemo(() => {
    if (scopeType === 'National') return getMetersInScope('National', '');
    if (!scopeValue) return [];
    return getMetersInScope(scopeType, scopeValue);
  }, [scopeType, scopeValue]);

  const previewStats = useMemo(
    () => (previewMeters.length ? computeMeterBillingStats(previewMeters) : null),
    [previewMeters],
  );

  function runExport(id: string) {
    setExportingId(id);
    let step = 0;
    const run = () => {
      if (step >= EXPORT_STEPS.length) {
        setBatches(prev => prev.map(b => b.id === id ? { ...b, exportStatus: 'Exported', billingSyncStatus: 'Exported' } : b));
        setExportingId(null);
        success('Export Complete', 'Billing determinants exported to CIS successfully');
        return;
      }
      setBatches(prev => prev.map(b => b.id === id ? { ...b, exportStatus: step < 3 ? 'In Progress' : 'Exported' } : b));
      step++;
      setTimeout(run, 600);
    };
    run();
  }

  function downloadReadinessReport(batch?: BillingBatch) {
    const r = REPORT_REGISTRY.find(x => x.id === 'R2');
    if (!r) return;
    exportReportHtml(r, {
      'Billing Cycle': cycleFilter,
      Company: (batch?.company ?? companyFilter) || 'All Companies (National)',
      Governorate: batch?.governorate ?? govFilter,
    });
    success('Report Downloaded', 'Billing readiness report uses the same figures as this page and the dashboard.');
  }

  function downloadInvoiceForBatch(batch: BillingBatch) {
    const meters = batch.scopeType && batch.scopeLabel
      ? getMetersInScope(
          batch.scopeType,
          batch.scopeType === 'Single Meter' ? batch.meterNo ?? batch.scopeLabel : batch.scopeLabel,
        )
      : METER_POOL.filter(m => m.governorate === batch.governorate);
    const items = buildBillingLineItems(meters);
    exportBillingInvoice(batch, items, generateBillingRunNo());
    success('Invoice Downloaded', `Billing invoice for ${batch.scopeLabel ?? batch.governorate}`);
  }

  function startBillingRun() {
    const meters = scopeType === 'National' ? getMetersInScope('National', '') : getMetersInScope(scopeType, scopeValue);
    if (meters.length === 0) {
      info('Select Scope', 'Choose a valid scope before generating billing');
      return;
    }

    setLaunching(true);
    setShowWizard(false);
    setWizardStep(1);

    const runNo = generateBillingRunNo();
    const label = resolveScopeLabel(scopeType, scopeValue || 'National');
    const batch = createBillingBatch(meters, runCycle, scopeType, label, `BB-RUN-${Date.now()}`);
    const lineItems = buildBillingLineItems(meters);

    setRunModal({ runNo, step: 0, done: false, batch, lineItems });

    const advance = (step: number) => {
      if (step >= BILLING_RUN_STEPS.length) {
        setBatches(prev => [batch, ...prev]);
        setCycleFilter(runCycle);
        setRunModal({ runNo, step: BILLING_RUN_STEPS.length, done: true, batch, lineItems });
        setLaunching(false);
        success('Billing Generated', `${runNo}: ${batch.approvedReads} ready · ${formatIQD(batch.totalAmountIqd ?? 0)}`);
        return;
      }
      setRunModal(prev => prev ? { ...prev, step } : null);
      setTimeout(() => advance(step + 1), 750);
    };
    setTimeout(() => advance(0), 400);
  }

  const exportedBatches = cycleBatches.filter(b => b.exportStatus === 'Exported').length;
  const isCurrentCycle = cycleFilter === getCurrentBillingCycle();
  const dashboardMatch = isCurrentCycle && !companyFilter && !govFilter;

  const columns = [
    { key: 'scope', header: 'Scope', render: (b: BillingBatch) => <span className="text-xs text-slate-400">{b.scopeLabel ?? b.governorate}</span> },
    { key: 'company', header: 'Company', render: (b: BillingBatch) => <span className="text-xs font-medium text-white">{b.company.replace(' Distribution Company', ' DC').replace('Ministry of Electricity — National', 'National')}</span> },
    { key: 'governorate', header: 'Governorate', render: (b: BillingBatch) => <span className="text-xs text-slate-300">{b.governorate}</span> },
    { key: 'approvedReads', header: 'Approved Reads', render: (b: BillingBatch) => <span className="font-medium text-emerald-400">{formatNumber(b.approvedReads)}</span> },
    { key: 'estimatedReads', header: 'Estimated', render: (b: BillingBatch) => <span className="text-amber-400">{formatNumber(b.estimatedReads)}</span> },
    { key: 'exceptions', header: 'Exceptions', render: (b: BillingBatch) => <span className="text-red-400">{formatNumber(b.exceptions)}</span> },
    {
      key: 'readiness', header: 'Readiness %',
      render: (b: BillingBatch) => (
        <div className="flex items-center gap-2 min-w-28">
          <div className="flex-1 bg-slate-700 rounded-full h-1.5">
            <div className={`h-1.5 rounded-full ${b.readiness >= 90 ? 'bg-emerald-400' : b.readiness >= 80 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${b.readiness}%` }} />
          </div>
          <span className="text-xs text-slate-300 w-10 text-right">{formatPercent(b.readiness)}</span>
        </div>
      ),
    },
    { key: 'consumption', header: 'kWh', render: (b: BillingBatch) => <span className="text-xs text-blue-300">{formatNumber(b.totalConsumptionKwh ?? 0, 1)}</span> },
    { key: 'amount', header: 'Est. IQD', render: (b: BillingBatch) => <span className="text-xs font-medium text-teal-300">{formatIQD(b.totalAmountIqd ?? 0)}</span> },
    { key: 'billingSyncStatus', header: 'Billing Sync', render: (b: BillingBatch) => <Badge variant="status">{b.billingSyncStatus}</Badge> },
    { key: 'exportStatus', header: 'Export Status', render: (b: BillingBatch) => <Badge variant="status">{b.exportStatus}</Badge> },
    { key: 'generatedAt', header: 'Generated At', render: (b: BillingBatch) => <span className="text-xs text-slate-400">{formatDateTime(b.generatedAt)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (b: BillingBatch) => (
        <BillingActionMenu
          batch={b}
          exporting={exportingId === b.id}
          onExport={() => runExport(b.id)}
          onDownload={() => downloadReadinessReport(b)}
          onInvoice={() => downloadInvoiceForBatch(b)}
          onRecalc={() => {
            const meters = b.scopeType && (b.scopeLabel || b.meterNo)
              ? getMetersInScope(b.scopeType, b.scopeType === 'Single Meter' ? (b.meterNo ?? b.scopeLabel!) : b.scopeLabel!)
              : getMetersInScope('Governorate', b.governorate);
            const updated = createBillingBatch(meters, b.cycle, b.scopeType ?? 'Governorate', b.scopeLabel ?? b.governorate, b.id);
            setBatches(prev => prev.map(x => x.id === b.id ? updated : x));
            info('Recalculated', `Updated from ${meters.length} meter reads`);
          }}
        />
      ),
    },
  ];

  type LineRow = BillingLineItem & { id: string };
  const lineItemColumns = [
    { key: 'meterNo', header: 'Meter', render: (l: LineRow) => <span className="font-mono text-xs text-blue-300">{l.meterNo}</span> },
    { key: 'customer', header: 'Customer', render: (l: LineRow) => <span className="text-xs text-white truncate max-w-32 block">{l.customerName}</span> },
    { key: 'feeder', header: 'Feeder', render: (l: LineRow) => <span className="font-mono text-xs text-slate-400">{l.feeder}</span> },
    { key: 'consumption', header: 'kWh', render: (l: LineRow) => <span className="font-medium">{formatNumber(l.consumptionKwh, 1)}</span> },
    { key: 'status', header: 'Status', render: (l: LineRow) => <Badge variant="status">{l.billingStatus}</Badge> },
    { key: 'amount', header: 'Amount', render: (l: LineRow) => <span className={l.amountIqd > 0 ? 'text-emerald-400 font-medium' : 'text-slate-500'}>{l.amountIqd > 0 ? formatIQD(l.amountIqd) : '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing Determinants"
        description="Generate billing by meter, feeder, governorate or national — from registered smart meter reads"
        icon={Receipt}
        iconColor="text-teal-400"
      >
        <Button variant="primary" icon={Plus} onClick={() => { setShowWizard(true); setWizardStep(1); setScopeType('Governorate'); setScopeValue(''); setRunCycle(cycleFilter); }}>
          New Billing Run
        </Button>
        <Button variant="secondary" icon={Download} onClick={() => downloadReadinessReport()}>Cycle Report</Button>
      </PageHeader>

      {dashboardMatch && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-4 py-2.5 text-xs text-emerald-300">
          Current cycle KPIs match Command Center: <strong>{formatNumber(nationalKpi.billingReadyReads)}</strong> billing-ready reads · <strong>{formatNumber(nationalKpi.readsUnderVee)}</strong> in VEE queue (national fleet {NATIONAL_KPIS.totalMeters} meters).
        </div>
      )}

      <div className="flex items-center gap-3 bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-3">
        <span className="text-xs text-slate-400 font-medium">Billing Cycle:</span>
        <Select
          options={billingCycles.map((c, i) => ({
            value: c,
            label: i === billingCycles.length - 1 ? `${c} (Current)` : c,
          }))}
          value={cycleFilter}
          onChange={e => setCycleFilter(e.target.value)}
          className="w-44"
        />
        <span className="text-xs text-slate-500 ml-auto">Tariff preview: {TARIFF_IQD_PER_KWH} IQD/kWh</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard
          title="Billing-Ready Reads"
          value={dashboardMatch ? nationalKpi.billingReadyReads : tableAgg.approved}
          icon={CheckCircle}
          iconColor="text-emerald-400"
          subtitle={dashboardMatch ? 'Matches dashboard' : `In filtered view`}
        />
        <KpiCard title="Estimated" value={dashboardMatch ? nationalKpi.estimatedReads : tableAgg.estimated} icon={Clock} iconColor="text-amber-400" subtitle="VEE-filled reads" />
        <KpiCard title="Pending VEE" value={dashboardMatch ? nationalKpi.readsUnderVee : tableAgg.exceptions} icon={AlertTriangle} iconColor="text-red-400" subtitle="Not billable yet" />
        <KpiCard title="Est. Invoice" value={formatIQD(dashboardMatch ? nationalKpi.totalAmountIqd : tableAgg.totalAmountIqd)} icon={Receipt} iconColor="text-teal-400" subtitle={`${formatNumber(dashboardMatch ? nationalKpi.totalConsumptionKwh : tableAgg.totalConsumptionKwh, 1)} kWh`} animate={false} />
      </div>

      <div className="flex gap-2 flex-wrap">
        <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.shortName }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-52" />
        <Select options={ALL_GOVS.map(g => ({ value: g, label: g }))} placeholder="All Governorates" value={govFilter} onChange={e => setGovFilter(e.target.value)} className="w-44" />
        {(companyFilter || govFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setCompanyFilter(''); setGovFilter(''); }}>Clear</Button>
        )}
        <span className="text-xs text-slate-500 self-center ml-auto">{exportedBatches} batches exported · {filtered.length} in view</span>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">Billing Batches — {cycleFilter}</h3>
        </div>
        <DataTable columns={columns} data={filtered} pageSize={12} />
      </div>

      {/* New Billing Run Wizard */}
      <Modal open={showWizard} onClose={() => { setShowWizard(false); setWizardStep(1); }} title="New Billing Run" subtitle={`Step ${wizardStep} of 4`} size="lg">
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${s < wizardStep ? 'bg-emerald-500 border-emerald-500 text-white' : s === wizardStep ? 'border-teal-400 text-teal-400' : 'border-slate-600 text-slate-600'}`}>
                  {s < wizardStep ? '✓' : s}
                </div>
                {s < 4 && <div className={`h-0.5 w-8 ${s < wizardStep ? 'bg-emerald-500' : 'bg-slate-700'}`} />}
              </div>
            ))}
          </div>

          {wizardStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 1: Billing scope</h3>
              <p className="text-xs text-slate-500">Choose what to bill — one meter, a feeder, a governorate, a company, or the full national fleet.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SCOPE_OPTIONS.map(s => (
                  <button key={s} onClick={() => { setScopeType(s); setScopeValue(''); }} className={`p-3 rounded-lg border text-sm font-medium transition-all text-left ${scopeType === s ? 'border-teal-500 bg-teal-500/10 text-teal-300' : 'border-slate-700 text-slate-400 hover:border-slate-600'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 2: Scope details</h3>
              {scopeType === 'National' && (
                <p className="text-xs text-slate-400 bg-slate-800 rounded-lg p-3">All {NATIONAL_KPIS.totalMeters} smart meters in the national deployment.</p>
              )}
              {scopeType === 'Company' && (
                <Select label="Distribution company" options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.name }))} placeholder="Select company..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {scopeType === 'Governorate' && (
                <Select label="Governorate" options={ALL_GOVS.map(g => ({ value: g, label: g }))} placeholder="Select governorate..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {scopeType === 'Feeder' && (
                <Select label="11 kV Feeder (one per governorate)" options={ALL_FEEDERS.map(f => ({ value: f, label: f }))} placeholder="Select feeder..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {scopeType === 'Single Meter' && (
                <Select label="Smart meter" options={ALL_METER_OPTIONS} placeholder="Search meter no..." value={scopeValue} onChange={e => setScopeValue(e.target.value)} />
              )}
              {previewStats && (
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-800 rounded-lg p-2 border border-slate-700/50"><div className="font-bold text-white">{previewStats.total}</div><div className="text-slate-500">Meters</div></div>
                  <div className="bg-slate-800 rounded-lg p-2 border border-slate-700/50"><div className="font-bold text-emerald-400">{previewStats.approved}</div><div className="text-slate-500">Ready</div></div>
                  <div className="bg-slate-800 rounded-lg p-2 border border-slate-700/50"><div className="font-bold text-teal-300">{formatIQD(previewStats.totalAmountIqd)}</div><div className="text-slate-500">Est. invoice</div></div>
                </div>
              )}
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 3: Billing cycle</h3>
              <Select
                label="Cycle"
                options={billingCycles.map((c, i) => ({ value: c, label: i === billingCycles.length - 1 ? `${c} (Current)` : c }))}
                value={runCycle}
                onChange={e => setRunCycle(e.target.value)}
              />
            </div>
          )}

          {wizardStep === 4 && previewStats && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white">Step 4: Review & generate</h3>
              <div className="bg-slate-800 rounded-lg border border-slate-700/50 divide-y divide-slate-700/30 text-sm">
                {[
                  { label: 'Scope', value: resolveScopeLabel(scopeType, scopeValue || 'National') },
                  { label: 'Meters', value: String(previewStats.total) },
                  { label: 'Billing-ready', value: String(previewStats.approved) },
                  { label: 'Consumption', value: `${formatNumber(previewStats.totalConsumptionKwh, 1)} kWh` },
                  { label: 'Est. invoice', value: formatIQD(previewStats.totalAmountIqd) },
                  { label: 'Cycle', value: runCycle },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between px-4 py-2.5">
                    <span className="text-slate-400">{label}</span>
                    <span className="text-white font-medium">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => { if (wizardStep === 1) setShowWizard(false); else setWizardStep(s => s - 1); }}>
              {wizardStep === 1 ? 'Cancel' : '← Back'}
            </Button>
            {wizardStep < 4 ? (
              <Button
                variant="primary"
                disabled={wizardStep === 2 && scopeType !== 'National' && !scopeValue}
                onClick={() => setWizardStep(s => s + 1)}
              >
                Continue →
              </Button>
            ) : (
              <Button variant="primary" loading={launching} onClick={startBillingRun}>
                Generate Billing
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Run progress / result */}
      <Modal open={!!runModal} onClose={() => setRunModal(null)} title={runModal?.done ? 'Billing Generated' : 'Generating Billing'} subtitle={runModal?.runNo} size="xl">
        {runModal && (
          <div className="space-y-4">
            {!runModal.done ? (
              <div className="space-y-3">
                {BILLING_RUN_STEPS.map((step, i) => (
                  <div key={step} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${i < runModal.step ? 'bg-emerald-500 border-emerald-500' : i === runModal.step ? 'border-teal-400 animate-pulse' : 'border-slate-600'}`}>
                      {i < runModal.step && <span className="text-white text-xs">✓</span>}
                    </div>
                    <span className={`text-sm ${i <= runModal.step ? 'text-slate-200' : 'text-slate-600'}`}>{step}</span>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-slate-800 rounded-lg p-3 text-center border border-emerald-500/20">
                    <div className="text-lg font-bold text-emerald-400">{runModal.batch.approvedReads}</div>
                    <div className="text-[10px] text-slate-500">Ready to bill</div>
                  </div>
                  <div className="bg-slate-800 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-amber-400">{runModal.batch.estimatedReads}</div>
                    <div className="text-[10px] text-slate-500">Estimated</div>
                  </div>
                  <div className="bg-slate-800 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-blue-300">{formatNumber(runModal.batch.totalConsumptionKwh ?? 0, 1)}</div>
                    <div className="text-[10px] text-slate-500">kWh</div>
                  </div>
                  <div className="bg-slate-800 rounded-lg p-3 text-center border border-teal-500/20">
                    <div className="text-lg font-bold text-teal-300">{formatIQD(runModal.batch.totalAmountIqd ?? 0)}</div>
                    <div className="text-[10px] text-slate-500">Invoice total</div>
                  </div>
                </div>
                <DataTable columns={lineItemColumns} data={runModal.lineItems as LineRow[]} pageSize={8} />
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setRunModal(null)}>Close</Button>
                  <Button variant="primary" className="flex-1" icon={Download} onClick={() => { exportBillingInvoice(runModal.batch, runModal.lineItems, runModal.runNo); success('Invoice saved', 'HTML invoice downloaded'); }}>
                    Download Invoice
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
