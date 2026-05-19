'use client';
import { useState, useMemo } from 'react';
import { ClipboardList, Clock, Play, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { WORK_QUEUE } from '@/data';
import { formatDateTime, relativeTime } from '@/lib/utils';
import type { WorkQueueItem } from '@/types';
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

const priorityColor = (p: string) => {
  if (p === 'Urgent') return 'text-red-400 bg-red-400/10 border-red-400/20';
  if (p === 'High') return 'text-orange-400 bg-orange-400/10 border-orange-400/20';
  if (p === 'Normal') return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
  return 'text-slate-400 bg-slate-700/50 border-slate-600/30';
};

function isOverdue(dueDate: string): boolean {
  return new Date(dueDate) < new Date();
}

export default function WorkQueuePage() {
  const { success, warning, info } = useToast();
  const [tasks, setTasks] = useState<WorkQueueItem[]>(WORK_QUEUE);
  const [typeFilter, setTypeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeSearch, setAssigneeSearch] = useState('');

  const filtered = useMemo(() => tasks.filter(t => {
    if (typeFilter && t.type !== typeFilter) return false;
    if (priorityFilter && t.priority !== priorityFilter) return false;
    if (statusFilter && t.status !== statusFilter) return false;
    if (assigneeSearch && !t.assignedTo.toLowerCase().includes(assigneeSearch.toLowerCase())) return false;
    return true;
  }), [tasks, typeFilter, priorityFilter, statusFilter, assigneeSearch]);

  const pending = tasks.filter(t => t.status === 'Pending').length;
  const inProgress = tasks.filter(t => t.status === 'In Progress').length;
  const overdue = tasks.filter(t => isOverdue(t.dueDate) && t.status !== 'Completed').length;
  const completedToday = tasks.filter(t => t.status === 'Completed').length;

  function updateTask(id: string, status: WorkQueueItem['status']) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
  }

  // Priority chart
  const priorityChart = useMemo(() => {
    const map: Record<string, number> = { Urgent: 0, High: 0, Normal: 0, Low: 0 };
    tasks.forEach(t => { map[t.priority] = (map[t.priority] ?? 0) + 1; });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [tasks]);

  const taskTypes = [...new Set(tasks.map(t => t.type))];

  const columns = [
    { key: 'taskNo', header: 'Task No.', render: (t: WorkQueueItem) => <span className="font-mono text-xs text-blue-300">{t.taskNo}</span> },
    { key: 'type', header: 'Type', render: (t: WorkQueueItem) => <span className="text-xs font-medium text-white">{t.type}</span> },
    {
      key: 'priority', header: 'Priority',
      render: (t: WorkQueueItem) => <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${priorityColor(t.priority)}`}>{t.priority}</span>,
    },
    { key: 'status', header: 'Status', render: (t: WorkQueueItem) => <Badge variant="status">{t.status}</Badge> },
    { key: 'assignedTo', header: 'Assigned To', render: (t: WorkQueueItem) => <span className="text-xs text-slate-300">{t.assignedTo}</span> },
    { key: 'createdAt', header: 'Created', render: (t: WorkQueueItem) => <span className="text-xs text-slate-400">{relativeTime(t.createdAt)}</span> },
    {
      key: 'dueDate', header: 'Due Date',
      render: (t: WorkQueueItem) => {
        const od = isOverdue(t.dueDate) && t.status !== 'Completed';
        return (
          <span className={`text-xs font-medium ${od ? 'text-red-400' : 'text-slate-300'}`}>
            {od && '⚠ '}
            {formatDateTime(t.dueDate).split(',')[0]}
          </span>
        );
      },
    },
    { key: 'description', header: 'Description', render: (t: WorkQueueItem) => <span className="text-xs text-slate-400 max-w-40 block truncate" title={t.description}>{t.description}</span> },
    { key: 'relatedEntityId', header: 'Related Entity', render: (t: WorkQueueItem) => <span className="font-mono text-xs text-slate-500">{t.relatedEntityId}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (t: WorkQueueItem) => (
        <div className="flex gap-1">
          {t.status === 'Pending' && (
            <Button variant="primary" size="sm" icon={Play} onClick={() => { updateTask(t.id, 'In Progress'); info('Started', `${t.taskNo} is now in progress`); }}>Start</Button>
          )}
          {t.status === 'In Progress' && (
            <Button variant="success" size="sm" icon={CheckCircle} onClick={() => { updateTask(t.id, 'Completed'); success('Completed', `${t.taskNo} marked as complete`); }}>Complete</Button>
          )}
          {(t.status === 'Pending' || t.status === 'In Progress') && (
            <Button variant="warning" size="sm" onClick={() => { updateTask(t.id, 'Awaiting Approval'); warning('Escalated', `${t.taskNo} escalated for review`); }}>Escalate</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Work Queue" description="Manage all pending operational tasks, approvals and field assignments" icon={ClipboardList} iconColor="text-blue-400" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Pending Tasks" value={pending} icon={Clock} iconColor="text-amber-400" subtitle="Awaiting action" />
        <KpiCard title="In Progress" value={inProgress} icon={Play} iconColor="text-blue-400" subtitle="Currently being worked" />
        <KpiCard title="Overdue" value={overdue} icon={AlertTriangle} iconColor="text-red-400" subtitle="Past due date" />
        <KpiCard title="Completed" value={completedToday} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Closed tasks" />
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <Select options={taskTypes.map(t => ({ value: t, label: t }))} placeholder="All Task Types" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-52" />
        <Select options={['Urgent', 'High', 'Normal', 'Low'].map(p => ({ value: p, label: p }))} placeholder="All Priorities" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="w-36" />
        <Select options={['Pending', 'In Progress', 'Awaiting Approval', 'Overdue', 'Completed'].map(s => ({ value: s, label: s }))} placeholder="All Statuses" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-44" />
        <Input placeholder="Search assignee..." value={assigneeSearch} onChange={e => setAssigneeSearch(e.target.value)} className="w-48" />
        {(typeFilter || priorityFilter || statusFilter || assigneeSearch) && (
          <Button variant="ghost" size="sm" onClick={() => { setTypeFilter(''); setPriorityFilter(''); setStatusFilter(''); setAssigneeSearch(''); }}>Clear</Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Work Queue</h3>
            <span className="text-xs text-slate-500">{filtered.length} tasks</span>
          </div>
          <DataTable columns={columns} data={filtered} pageSize={10} />
        </div>

        <div className="space-y-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Priority Distribution</h3>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={priorityChart} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#3b82f6" radius={[2, 2, 0, 0]} name="Tasks" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Overdue Tasks</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {tasks.filter(t => isOverdue(t.dueDate) && t.status !== 'Completed').map(t => (
                <div key={t.id} className="flex items-start gap-2 bg-red-500/5 border border-red-500/20 rounded-lg p-2">
                  <AlertTriangle size={11} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-white truncate">{t.type}</div>
                    <div className="text-xs text-slate-500">{t.taskNo} · {t.assignedTo}</div>
                  </div>
                  <span className={`text-xs px-1.5 py-0.5 rounded border flex-shrink-0 ${priorityColor(t.priority)}`}>{t.priority}</span>
                </div>
              ))}
              {tasks.filter(t => isOverdue(t.dueDate) && t.status !== 'Completed').length === 0 && (
                <div className="text-xs text-slate-500 py-2">No overdue tasks</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
