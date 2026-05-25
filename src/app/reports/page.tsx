'use client';
import { useState } from 'react';
import { BarChart3, FileText, Download, RefreshCw, Eye, FileDown } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatDateTime } from '@/lib/utils';
import { REPORT_REGISTRY, type ReportMeta } from '@/lib/report-generator';
import { exportReportHtml } from '@/lib/export';
import { MdmsBrandMark } from '@/components/ui/mdms-brand-mark';
import { BRAND } from '@/lib/brand';
import { getReportDateRange, randomInHistoryWindow } from '@/data/timeline';

const CATEGORIES = ['All', 'Operations', 'Billing', 'Revenue', 'Executive', 'Technical'];

const categoryColor: Record<string, string> = {
  Operations: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  Billing: 'text-teal-400 bg-teal-400/10 border-teal-400/20',
  Revenue: 'text-red-400 bg-red-400/10 border-red-400/20',
  Executive: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
  Technical: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
};

type ReportState = { lastGenerated: string; available: boolean };
type ReportStates = Record<string, ReportState>;

export default function ReportsPage() {
  const { success, info } = useToast();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [previewReport, setPreviewReport] = useState<ReportMeta | null>(null);
  const defaultRange = getReportDateRange();
  const [dateFrom, setDateFrom] = useState(defaultRange.from);
  const [dateTo, setDateTo] = useState(defaultRange.to);
  const [companyFilter, setCompanyFilter] = useState('');
  const [generating, setGenerating] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [reportStates, setReportStates] = useState<ReportStates>(
    Object.fromEntries(REPORT_REGISTRY.map((r, idx) => [r.id, {
      lastGenerated: randomInHistoryWindow(idx + 800),
      available: idx % 3 !== 0,
    }]))
  );

  const filtered = REPORT_REGISTRY.filter(r => categoryFilter === 'All' || r.category === categoryFilter);

  function getFilters() {
    const filters: Record<string, string> = { 'Date Range': `${dateFrom} to ${dateTo}` };
    if (companyFilter) {
      const c = DISTRIBUTION_COMPANIES.find(dc => dc.id === companyFilter);
      if (c) filters['Company'] = c.name;
    }
    return filters;
  }

  function startGenerate(report: ReportMeta) {
    setGenerating(report.id);
    setProgress(0);
    const steps = [15, 35, 55, 72, 88, 100];
    let i = 0;
    const tick = () => {
      if (i >= steps.length) {
        setReportStates(prev => ({ ...prev, [report.id]: { lastGenerated: new Date().toISOString(), available: true } }));
        setGenerating(null);
        setProgress(0);
        success('Report Ready', `${report.name} generated — click Preview or Export HTML to view.`);
        return;
      }
      setProgress(steps[i]);
      i++;
      setTimeout(tick, 350 + Math.random() * 200);
    };
    setTimeout(tick, 200);
  }

  function exportHtml(report: ReportMeta) {
    exportReportHtml(report, getFilters());
    success('HTML Report Downloaded', 'Official MDMS report saved to Downloads.');
  }

  function openPreview(report: ReportMeta) {
    setPreviewReport(report);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Reports Center" description="Generate, preview and export operational reports from live MDMS data" icon={BarChart3} iconColor="text-blue-400">
        <Button variant="ghost" size="sm" icon={RefreshCw} onClick={() => info('Refreshing', 'Report catalog refreshed')}>Refresh</Button>
      </PageHeader>

      {/* Filters */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
        <span className="text-xs text-slate-400 font-medium shrink-0">Report Filters:</span>
        <Input type="date" label="" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-full sm:w-36 py-1.5" placeholder="From" />
        <Input type="date" label="" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-full sm:w-36 py-1.5" placeholder="To" />
        <Select
          options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.id, label: c.shortName }))}
          placeholder="All Companies"
          value={companyFilter}
          onChange={e => setCompanyFilter(e.target.value)}
          className="w-full sm:w-48"
        />
      </div>

      {/* Category filter */}
      <div className="flex items-center gap-2 flex-wrap">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${categoryFilter === cat ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Report cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(report => {
          const state = reportStates[report.id];
          const isGenerating = generating === report.id;
          return (
            <div key={report.id} className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-600/50 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-white leading-tight">{report.name}</h3>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${categoryColor[report.category]}`}>{report.category}</span>
                    {state?.available && <span className="text-xs text-emerald-500">● Available</span>}
                  </div>
                </div>
                <FileText size={16} className="text-slate-600 flex-shrink-0 mt-0.5" />
              </div>

              {/* KPI preview */}
              <div className="grid grid-cols-2 gap-1.5">
                {report.kpis.slice(0, 4).map((kpi, i) => (
                  <div key={i} className="bg-slate-800 rounded-md px-2.5 py-1.5">
                    <div className="text-sm font-bold" style={{ color: kpi.color ?? '#3b82f6' }}>{kpi.value}</div>
                    <div className="text-xs text-slate-500 truncate">{kpi.label}</div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-slate-600 border-t border-slate-700/30 pt-2">
                Last generated: {state?.available ? formatDateTime(state.lastGenerated) : 'Not yet generated'}
              </div>

              {isGenerating && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Generating report...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="bg-slate-700 rounded-full h-1.5">
                    <div className="h-1.5 rounded-full bg-blue-400 transition-all duration-300" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-1.5">
                <Button
                  variant={isGenerating ? 'ghost' : 'primary'}
                  size="sm"
                  icon={RefreshCw}
                  loading={isGenerating}
                  className="flex-1 min-w-0"
                  onClick={() => startGenerate(report)}
                >
                  {isGenerating ? 'Generating...' : 'Generate'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Eye}
                  disabled={!state?.available || isGenerating}
                  onClick={() => openPreview(report)}
                  title="Preview report"
                  className="flex-1 sm:flex-none"
                >
                  Preview
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  icon={FileDown}
                  disabled={!state?.available || isGenerating}
                  onClick={() => exportHtml(report)}
                  title="Download HTML report"
                  className="flex-1 sm:flex-none"
                >
                  HTML
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      {previewReport && (
        <Modal
          open={!!previewReport}
          onClose={() => setPreviewReport(null)}
          title={`Report Preview: ${previewReport.name}`}
          subtitle={`Generated ${new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`}
          size="xl"
        >
          <div className="space-y-5">
            {/* Report header */}
            <div className="bg-gradient-to-r from-blue-900/30 to-slate-800/30 border border-blue-700/30 rounded-lg p-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 mb-1">
                    <MdmsBrandMark size={32} className="shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-blue-300 block">{BRAND.name}</span>
                      <span className="text-[10px] text-slate-500">{BRAND.subtitle}</span>
                    </div>
                  </div>
                  <h2 className="text-base font-bold text-white">{previewReport.name}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{previewReport.summary}</p>
                </div>
                <div className="text-left sm:text-right text-xs text-slate-500 shrink-0">
                  <div>Generated by: Ministry Operator</div>
                  <div>{new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                  <div>Version: v2.4.1</div>
                </div>
              </div>
            </div>

            {/* KPI summary */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Key Performance Indicators</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {previewReport.kpis.map((kpi, i) => (
                  <div key={i} className="bg-slate-800 border border-slate-700/50 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold" style={{ color: kpi.color ?? '#3b82f6' }}>{kpi.value}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary section */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Executive Summary</h3>
              <div className="bg-slate-800 border border-slate-700/30 rounded-lg p-3 text-sm text-slate-300 leading-relaxed">
                {previewReport.summary}
              </div>
            </div>

            {/* Applied filters */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Applied Filters</h3>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-300">Date Range: {dateFrom} → {dateTo}</span>
                {companyFilter && <span className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-300">Company: {DISTRIBUTION_COMPANIES.find(c => c.id === companyFilter)?.name}</span>}
                {!companyFilter && <span className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-300">Company: All Companies (National)</span>}
              </div>
            </div>

            <div className="border-t border-slate-700/50 pt-4 flex flex-col-reverse sm:flex-row gap-2 sm:justify-between">
              <Button variant="ghost" onClick={() => setPreviewReport(null)} className="w-full sm:w-auto">Close Preview</Button>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="primary"
                  icon={FileDown}
                  onClick={() => { exportHtml(previewReport); setPreviewReport(null); }}
                >
                  Download HTML Report
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
