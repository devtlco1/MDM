/**
 * Unified client-side export helpers — UI-only, no backend.
 */

import { downloadHtmlReport, getReportFilename, generateBillingInvoiceHtml, REPORT_REGISTRY, type ReportMeta } from '@/lib/report-generator';
import type { BillingBatch, BillingLineItem } from '@/types';

export function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportReportHtml(report: ReportMeta, filters: Record<string, string> = {}) {
  const html = report.generator(filters);
  downloadHtmlReport(html, getReportFilename(report));
}

export function exportDashboardSummary(data: {
  totalMeters: number;
  onlineMeters: number;
  readSuccessRate: number;
  nationalLossIndex: number;
}) {
  const ts = new Date().toISOString().split('T')[0];
  const report = REPORT_REGISTRY.find(r => r.id === 'R10');
  if (report) {
    exportReportHtml(report, { 'Date Range': ts });
    return;
  }
  downloadTextFile(
    `Iraq National MDMS — Command Center Summary\nDate: ${ts}\nTotal Meters: ${data.totalMeters}\nOnline: ${data.onlineMeters}\nRead Success: ${data.readSuccessRate}%\nLoss Index: ${data.nationalLossIndex}%`,
    `IN-MDMS-Command-Center-${ts}.txt`
  );
}

export function exportGridReport() {
  const report = REPORT_REGISTRY.find(r => r.id === 'R9');
  if (report) exportReportHtml(report);
}

export function exportBillingInvoice(
  batch: BillingBatch,
  lineItems: BillingLineItem[],
  runNo: string,
) {
  const html = generateBillingInvoiceHtml(batch, lineItems, runNo);
  const scope = (batch.scopeLabel ?? batch.governorate).replace(/\s+/g, '-');
  downloadHtmlReport(html, `IN-MDMS-Billing-${scope}-${batch.cycle.replace(/\s+/g, '-')}`);
}
