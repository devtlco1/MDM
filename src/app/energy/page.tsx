'use client';
import { useState, useMemo } from 'react';
import { Zap, TrendingDown, Activity, AlertTriangle, RefreshCw, Download } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { ENERGY_BALANCE_NODES } from '@/data';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatMWh, formatPercent, formatNumber, seededRandom } from '@/lib/utils';
import type { EnergyBalanceNode, RiskLevel } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const LEVELS = ['Company', 'Governorate', 'Substation', 'Feeder', 'Transformer'] as const;
type Level = typeof LEVELS[number];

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

const riskBadge = (r: RiskLevel) => {
  if (r === 'Critical') return 'text-red-400 bg-red-400/10 border-red-400/20';
  if (r === 'High') return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
  if (r === 'Medium') return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
  return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
};

// Generate simulated sub-company rows
function generateSubRows(level: Level): EnergyBalanceNode[] {
  if (level === 'Company') return ENERGY_BALANCE_NODES;
  return DISTRIBUTION_COMPANIES.flatMap((c, ci) => {
    const items = level === 'Governorate' ? c.governorates : level === 'Substation' ? [`${c.id}-PS-1`, `${c.id}-PS-2`, `${c.id}-PS-3`] : level === 'Feeder' ? [`${c.id}-11-001`, `${c.id}-11-002`, `${c.id}-11-003`, `${c.id}-11-004`] : [`DT-${c.id}-001`, `DT-${c.id}-002`, `DT-${c.id}-003`, `DT-${c.id}-004`, `DT-${c.id}-005`];
    return items.map((item, i) => {
      const seed = ci * 31 + i * 17 + 7;
      const inputMwh = Math.floor(seededRandom(seed) * 5000 + 1000);
      const techLoss = parseFloat((seededRandom(seed + 1) * 10 + 2).toFixed(1));
      const ntlLoss = parseFloat((seededRandom(seed + 2) * 20 + 4).toFixed(1));
      const totalLoss = parseFloat((techLoss + ntlLoss).toFixed(1));
      const meteredMwh = Math.floor(inputMwh * (1 - totalLoss / 100));
      return {
        id: `${level}-${c.id}-${i}`,
        level,
        company: c.name,
        governorate: level === 'Governorate' ? item : c.governorates[0],
        substation: level === 'Substation' ? item : '',
        feeder: level === 'Feeder' ? item : '',
        transformer: level === 'Transformer' ? item : '',
        inputEnergyMwh: inputMwh,
        meteredEnergyMwh: meteredMwh,
        technicalLossPercent: techLoss,
        nonTechnicalLossPercent: ntlLoss,
        totalLossPercent: totalLoss,
        lossEnergyMwh: inputMwh - meteredMwh,
        riskLevel: (totalLoss > 30 ? 'Critical' : totalLoss > 20 ? 'High' : totalLoss > 12 ? 'Medium' : 'Low') as RiskLevel,
        customerCount: Math.floor(seededRandom(seed + 3) * 5000 + 500),
      };
    });
  });
}

export default function EnergyPage() {
  const { info } = useToast();
  const [activeLevel, setActiveLevel] = useState<Level>('Company');

  const data = useMemo(() => generateSubRows(activeLevel), [activeLevel]);

  const totalInput = data.reduce((s, n) => s + n.inputEnergyMwh, 0);
  const totalMetered = data.reduce((s, n) => s + n.meteredEnergyMwh, 0);
  const totalLossMwh = data.reduce((s, n) => s + n.lossEnergyMwh, 0);
  const avgLoss = data.length > 0 ? data.reduce((s, n) => s + n.totalLossPercent, 0) / data.length : 0;

  const chartData = activeLevel === 'Company' ? DISTRIBUTION_COMPANIES.map((c, ci) => {
    const node = ENERGY_BALANCE_NODES[ci];
    return { name: c.shortName, 'Technical Loss': node.technicalLossPercent, 'Non-Technical Loss': node.nonTechnicalLossPercent };
  }) : data.slice(0, 8).map(n => ({
    name: (n.governorate || n.substation || n.feeder || n.transformer || n.company).split(' ').slice(0, 2).join(' '),
    'Technical Loss': n.technicalLossPercent,
    'Non-Technical Loss': n.nonTechnicalLossPercent,
  }));

  const levelLabel = (n: EnergyBalanceNode) => {
    if (activeLevel === 'Company') return n.company.replace(' Distribution Company', ' DC');
    if (activeLevel === 'Governorate') return n.governorate;
    if (activeLevel === 'Substation') return n.substation;
    if (activeLevel === 'Feeder') return n.feeder;
    return n.transformer;
  };

  const columns = [
    { key: 'level', header: activeLevel, render: (n: EnergyBalanceNode) => <span className="text-xs font-medium text-white">{levelLabel(n)}</span> },
    ...(activeLevel !== 'Company' ? [{ key: 'company', header: 'Company', render: (n: EnergyBalanceNode) => <span className="text-xs text-slate-400">{n.company.replace(' Distribution Company', ' DC')}</span> }] : []),
    { key: 'inputEnergyMwh', header: 'Input Energy', render: (n: EnergyBalanceNode) => <span className="font-medium text-white">{formatMWh(n.inputEnergyMwh)}</span> },
    { key: 'meteredEnergyMwh', header: 'Metered Energy', render: (n: EnergyBalanceNode) => <span className="font-medium text-blue-400">{formatMWh(n.meteredEnergyMwh)}</span> },
    {
      key: 'technicalLossPercent', header: 'Technical Loss',
      render: (n: EnergyBalanceNode) => (
        <span className={n.technicalLossPercent > 8 ? 'text-red-400 font-medium' : n.technicalLossPercent > 5 ? 'text-amber-400' : 'text-emerald-400'}>
          {formatPercent(n.technicalLossPercent)}
        </span>
      ),
    },
    {
      key: 'nonTechnicalLossPercent', header: 'Non-Tech. Loss',
      render: (n: EnergyBalanceNode) => (
        <span className={n.nonTechnicalLossPercent > 20 ? 'text-red-400 font-medium' : n.nonTechnicalLossPercent > 12 ? 'text-amber-400' : 'text-emerald-400'}>
          {formatPercent(n.nonTechnicalLossPercent)}
        </span>
      ),
    },
    {
      key: 'totalLossPercent', header: 'Total Loss %',
      render: (n: EnergyBalanceNode) => (
        <span className={`font-bold ${n.totalLossPercent > 30 ? 'text-red-400' : n.totalLossPercent > 20 ? 'text-orange-400' : n.totalLossPercent > 12 ? 'text-amber-400' : 'text-emerald-400'}`}>
          {formatPercent(n.totalLossPercent)}
        </span>
      ),
    },
    { key: 'lossEnergyMwh', header: 'Loss Energy', render: (n: EnergyBalanceNode) => <span className="text-red-400 font-medium">{formatMWh(n.lossEnergyMwh)}</span> },
    {
      key: 'riskLevel', header: 'Risk Level',
      render: (n: EnergyBalanceNode) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${riskBadge(n.riskLevel)}`}>{n.riskLevel}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Energy Balance" description="Technical and non-technical loss analysis across the national distribution network" icon={Zap} iconColor="text-amber-400">
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => info('Analysis Refreshed', `Energy balance recalculated at ${activeLevel} level`)}>Refresh</Button>
        <Button variant="ghost" size="sm" icon={Download} onClick={() => info('Export Started', `Energy balance report exported for ${activeLevel} level analysis`)}>Export</Button>
      </PageHeader>

      {/* Energy formula */}
      <div className="bg-slate-800/50 border border-amber-700/30 rounded-lg px-4 py-3 flex items-center gap-4">
        <Zap size={16} className="text-amber-400 flex-shrink-0" />
        <div className="flex items-center gap-3 text-sm font-medium text-slate-200">
          <span className="text-blue-300">Input Energy</span>
          <span className="text-slate-500">−</span>
          <span className="text-emerald-300">Metered Customer Energy</span>
          <span className="text-slate-500">=</span>
          <span className="text-red-300">Loss Energy</span>
        </div>
        <div className="ml-auto text-xs text-slate-500">Loss = Technical (network) + Non-Technical (commercial/theft)</div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Total Input Energy" value={formatMWh(totalInput)} icon={Zap} iconColor="text-amber-400" subtitle={`${activeLevel} level`} animate={false} />
        <KpiCard title="Total Metered" value={formatMWh(totalMetered)} icon={Activity} iconColor="text-blue-400" subtitle="Customer metered energy" animate={false} />
        <KpiCard title="Total Loss Energy" value={formatMWh(totalLossMwh)} icon={TrendingDown} iconColor="text-red-400" subtitle="Unaccounted energy" animate={false} />
        <KpiCard title="Avg Loss %" value={`${avgLoss.toFixed(1)}%`} icon={AlertTriangle} iconColor="text-orange-400" subtitle="Technical + non-technical" animate={false} />
      </div>

      {/* Level selector */}
      <div className="flex gap-1 border-b border-slate-700/50">
        {LEVELS.map(level => (
          <button key={level} onClick={() => setActiveLevel(level)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeLevel === level ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}>
            {level}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Energy Balance — {activeLevel} Level</h3>
          <DataTable columns={columns} data={data} pageSize={10} />
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-white mb-1">Technical vs Non-Technical Loss</h3>
          <p className="text-xs text-slate-500 mb-4">By {activeLevel.toLowerCase()}</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 20, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} angle={-30} textAnchor="end" />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} unit="%" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
              <Bar dataKey="Technical Loss" fill="#3b82f6" stackId="a" name="Technical Loss" />
              <Bar dataKey="Non-Technical Loss" fill="#ef4444" stackId="a" name="Non-Technical Loss" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
