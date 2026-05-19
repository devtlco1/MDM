'use client';
import { useState } from 'react';
import { Receipt, CheckCircle, Clock, AlertTriangle, Upload, Download, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { BILLING_BATCHES } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatDateTime, formatNumber, formatPercent } from '@/lib/utils';
import type { BillingBatch } from '@/types';

const EXPORT_STEPS = ['Preparing', 'Validating', 'Exporting', 'Completed'];

export default function BillingPage() {
  const { success, error, info } = useToast();
  const [batches, setBatches] = useState<BillingBatch[]>(BILLING_BATCHES);
  const [companyFilter, setCompanyFilter] = useState('');
  const [govFilter, setGovFilter] = useState('');
  const [exportingId, setExportingId] = useState<string | null>(null);

  const filtered = batches.filter(b => {
    if (companyFilter && !b.company.includes(companyFilter)) return false;
    if (govFilter && b.governorate !== govFilter) return false;
    return true;
  });

  const totalReady = batches.reduce((s, b) => s + b.approvedReads, 0);
  const totalEstimated = batches.reduce((s, b) => s + b.estimatedReads, 0);
  const totalExceptions = batches.reduce((s, b) => s + b.exceptions, 0);
  const exportedBatches = batches.filter(b => b.exportStatus === 'Exported').length;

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

  function exportAll() {
    const pending = batches.filter(b => b.exportStatus !== 'Exported' && b.billingSyncStatus === 'Ready');
    if (pending.length === 0) { info('Nothing to Export', 'All ready batches already exported'); return; }
    info('Bulk Export', `Exporting ${pending.length} ready batches to CIS...`);
    let delay = 0;
    pending.forEach(b => {
      setTimeout(() => runExport(b.id), delay);
      delay += 800;
    });
  }

  const allGovs = [...new Set(batches.map(b => b.governorate))];
  const allCompanies = [...new Set(batches.map(b => b.company))];

  const columns = [
    { key: 'company', header: 'Company', render: (b: BillingBatch) => <span className="text-xs font-medium text-white">{b.company.replace(' Distribution Company', ' DC')}</span> },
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
    { key: 'billingSyncStatus', header: 'Billing Sync', render: (b: BillingBatch) => <Badge variant="status">{b.billingSyncStatus}</Badge> },
    { key: 'exportStatus', header: 'Export Status', render: (b: BillingBatch) => <Badge variant="status">{b.exportStatus}</Badge> },
    { key: 'generatedAt', header: 'Generated At', render: (b: BillingBatch) => <span className="text-xs text-slate-400">{formatDateTime(b.generatedAt)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (b: BillingBatch) => (
        <div className="flex gap-1">
          <Button
            variant={b.exportStatus === 'Exported' ? 'ghost' : 'primary'}
            size="sm"
            loading={exportingId === b.id}
            disabled={b.exportStatus === 'Exported'}
            icon={Upload}
            onClick={() => runExport(b.id)}
          >
            {b.exportStatus === 'Exported' ? 'Exported' : 'Export'}
          </Button>
          <Button variant="ghost" size="sm" icon={Download} onClick={() => success('Downloaded', `Billing batch ${b.governorate} downloaded`)}>DL</Button>
          <Button variant="ghost" size="sm" icon={RefreshCw} onClick={() => info('Recalculating', `Recalculating determinants for ${b.governorate}`)}>Recalc</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Billing Determinants" description="Manage billing cycle reads, approve determinants and export to CIS/Billing system" icon={Receipt} iconColor="text-teal-400">
        <Button variant="secondary" icon={RefreshCw} onClick={() => info('Generating', 'Generating billing determinants for all companies...')}>Generate Billing Determinants</Button>
        <Button variant="primary" icon={Upload} onClick={exportAll}>Export All to Billing</Button>
      </PageHeader>

      {/* Cycle selector */}
      <div className="flex items-center gap-3 bg-slate-800/50 border border-slate-700/50 rounded-lg px-4 py-3">
        <span className="text-xs text-slate-400 font-medium">Billing Cycle:</span>
        <Select
          options={[
            { value: 'May 2026', label: 'May 2026 (Current)' },
            { value: 'Apr 2026', label: 'April 2026' },
            { value: 'Mar 2026', label: 'March 2026' },
          ]}
          value="May 2026"
          onChange={() => {}}
          className="w-44"
        />
        <div className="ml-auto flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="text-xs text-emerald-400 font-medium">Cycle Active</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Reads Ready" value={totalReady} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Approved for billing" />
        <KpiCard title="Total Estimated" value={totalEstimated} icon={Clock} iconColor="text-amber-400" subtitle="Estimated by VEE engine" />
        <KpiCard title="Pending VEE" value={totalExceptions} icon={AlertTriangle} iconColor="text-red-400" subtitle="Exceptions not resolved" />
        <KpiCard title="Exported Batches" value={exportedBatches} icon={Upload} iconColor="text-blue-400" subtitle={`of ${batches.length} total batches`} />
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select options={allCompanies.map(c => ({ value: c, label: c.replace(' Distribution Company', ' DC') }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-52" />
        <Select options={allGovs.map(g => ({ value: g, label: g }))} placeholder="All Governorates" value={govFilter} onChange={e => setGovFilter(e.target.value)} className="w-44" />
        {(companyFilter || govFilter) && (
          <Button variant="ghost" size="sm" onClick={() => { setCompanyFilter(''); setGovFilter(''); }}>Clear</Button>
        )}
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">Billing Batch Status — May 2026</h3>
          <span className="text-xs text-slate-500">{filtered.length} batches</span>
        </div>
        <DataTable columns={columns} data={filtered} pageSize={12} />
      </div>
    </div>
  );
}
