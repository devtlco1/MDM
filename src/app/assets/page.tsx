'use client';
import { useState } from 'react';
import { Database, CheckCircle, AlertTriangle, Package, Wrench } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { ASSET_ITEMS } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';

import type { AssetItem } from '@/types';

const TABS = ['Smart Meters', 'Communication Modules', 'Transformers', 'Feeders'] as const;
type Tab = typeof TABS[number];

const TAB_TYPE_MAP: Record<Tab, AssetItem['type']> = {
  'Smart Meters': 'Smart Meter',
  'Communication Modules': 'Communication Module',
  'Transformers': 'Transformer',
  'Feeders': 'Feeder',
};

const statusColor = (s: string) => {
  if (s === 'Active') return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
  if (s === 'Faulty') return 'text-red-400 bg-red-400/10 border-red-400/20';
  if (s === 'In Warehouse') return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
  if (s === 'Decommissioned') return 'text-slate-400 bg-slate-700/50 border-slate-600/30';
  return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
};

const typeColor = (t: string) => {
  if (t === 'Smart Meter') return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
  if (t === 'Communication Module') return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
  if (t === 'Transformer') return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
  return 'text-teal-400 bg-teal-400/10 border-teal-400/20';
};

export default function AssetsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Smart Meters');
  const [companyFilter, setCompanyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [manufacturerFilter, setManufacturerFilter] = useState('');

  const tabType = TAB_TYPE_MAP[activeTab];
  const tabData = ASSET_ITEMS.filter(a => a.type === tabType);

  const countByTab = (tab: Tab) => ASSET_ITEMS.filter(a => a.type === TAB_TYPE_MAP[tab]).length;

  const filtered = tabData.filter(a => {
    if (companyFilter && !a.company.includes(companyFilter)) return false;
    if (statusFilter && a.status !== statusFilter) return false;
    if (manufacturerFilter && a.manufacturer !== manufacturerFilter) return false;
    return true;
  });

  const totalAssets = ASSET_ITEMS.length;
  const active = ASSET_ITEMS.filter(a => a.status === 'Active').length;
  const faulty = ASSET_ITEMS.filter(a => a.status === 'Faulty').length;
  const inWarehouse = ASSET_ITEMS.filter(a => a.status === 'In Warehouse').length;

  const manufacturers = [...new Set(ASSET_ITEMS.map(a => a.manufacturer))];

  const columns = [
    { key: 'assetNo', header: 'Asset No.', render: (a: AssetItem) => <span className="font-mono text-xs text-blue-300">{a.assetNo}</span> },
    {
      key: 'type', header: 'Type',
      render: (a: AssetItem) => <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${typeColor(a.type)}`}>{a.type}</span>,
    },
    { key: 'manufacturer', header: 'Manufacturer', render: (a: AssetItem) => <span className="text-xs font-medium text-white">{a.manufacturer}</span> },
    { key: 'model', header: 'Model', render: (a: AssetItem) => <span className="font-mono text-xs text-slate-400">{a.model}</span> },
    { key: 'serialNo', header: 'Serial No.', render: (a: AssetItem) => <span className="font-mono text-xs text-slate-400">{a.serialNo}</span> },
    {
      key: 'status', header: 'Status',
      render: (a: AssetItem) => <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${statusColor(a.status)}`}>{a.status}</span>,
    },
    { key: 'location', header: 'Location', render: (a: AssetItem) => <span className="text-xs text-slate-300">{a.location}</span> },
    { key: 'company', header: 'Company', render: (a: AssetItem) => <span className="text-xs text-slate-400">{a.company.replace(' Distribution Company', ' DC')}</span> },
    { key: 'installedDate', header: 'Installed', render: (a: AssetItem) => <span className="text-xs text-slate-400">{a.installedDate}</span> },
    {
      key: 'warrantyExpiry', header: 'Warranty',
      render: (a: AssetItem) => {
        const expired = new Date(a.warrantyExpiry) < new Date();
        return <span className={`text-xs ${expired ? 'text-red-400' : 'text-emerald-400'}`}>{a.warrantyExpiry}</span>;
      },
    },
    {
      key: 'firmware', header: 'Firmware',
      render: (a: AssetItem) => <span className="font-mono text-xs text-slate-500">{a.firmware ?? '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Asset Registry" description="Manage smart meters, communication modules, transformers and feeder assets" icon={Database} iconColor="text-blue-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Assets" value={totalAssets} icon={Database} iconColor="text-blue-400" subtitle="All registered assets" />
        <KpiCard title="Active" value={active} icon={CheckCircle} iconColor="text-emerald-400" subtitle="In-service assets" />
        <KpiCard title="Faulty" value={faulty} icon={AlertTriangle} iconColor="text-red-400" subtitle="Requiring maintenance" />
        <KpiCard title="In Warehouse" value={inWarehouse} icon={Package} iconColor="text-blue-400" subtitle="Ready for deployment" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-700/50">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab ? 'border-blue-400 text-blue-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}>
            {tab}
            <span className="ml-2 text-xs bg-slate-700 px-1.5 py-0.5 rounded-full">{countByTab(tab)}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.name, label: c.shortName }))} placeholder="All Companies" value={companyFilter} onChange={e => setCompanyFilter(e.target.value)} className="w-44" />
        <Select options={['Active', 'Inactive', 'Faulty', 'In Warehouse', 'Decommissioned'].map(s => ({ value: s, label: s }))} placeholder="All Statuses" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-40" />
        <Select options={manufacturers.map(m => ({ value: m, label: m }))} placeholder="All Manufacturers" value={manufacturerFilter} onChange={e => setManufacturerFilter(e.target.value)} className="w-40" />
        {(companyFilter || statusFilter || manufacturerFilter) && (
          <button onClick={() => { setCompanyFilter(''); setStatusFilter(''); setManufacturerFilter(''); }} className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1 rounded hover:bg-slate-700 transition-colors">Clear</button>
        )}
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white">{activeTab}</h3>
          <span className="text-xs text-slate-500">{filtered.length} assets</span>
        </div>
        <DataTable columns={columns} data={filtered} pageSize={10} emptyMessage={`No ${activeTab.toLowerCase()} found matching current filters.`} />
      </div>
    </div>
  );
}
