'use client';
import { useState } from 'react';
import { Cpu, Plus, Clock, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { KpiCard } from '@/components/ui/kpi-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { SERVICE_ORDERS } from '@/data';
import { METER_POOL } from '@/data/meters';
import { formatDateTime, relativeTime, generateOrderNo, randomIraqiName, seededRandom } from '@/lib/utils';
import type { ServiceOrder } from '@/types';

const ORDER_TYPES = ['Remote Disconnect', 'Remote Reconnect', 'Relay Status Check', 'Demand Reset', 'Tariff Update', 'Clock Synchronization', 'Load Limitation', 'Firmware Status Check'];
const REASONS = ['Non-payment', 'Tamper confirmed', 'Customer request', 'Court order', 'Safety hazard', 'Meter upgrade', 'Tariff change', 'Routine maintenance'];
const EXEC_STEPS = ['Draft', 'Pending Approval', 'Queued', 'Sent to HES', 'Executed', 'Verified'];

export default function OrdersPage() {
  const { success, error, info, warning } = useToast();
  const [orders, setOrders] = useState<ServiceOrder[]>(SERVICE_ORDERS);
  const [showModal, setShowModal] = useState(false);
  const [orderType, setOrderType] = useState('Remote Disconnect');
  const [meterNo, setMeterNo] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [reason, setReason] = useState('Non-payment');
  const [confirmed, setConfirmed] = useState(false);
  const [execStep, setExecStep] = useState(-1);
  const [submitting, setSubmitting] = useState(false);

  const pendingApproval = orders.filter(o => o.approvalStatus === 'Pending').length;
  const queued = orders.filter(o => o.executionStatus === 'Queued').length;
  const executedToday = orders.filter(o => o.executionStatus === 'Executed' || o.executionStatus === 'Verified').length;
  const failed = orders.filter(o => o.executionStatus === 'Failed').length;

  function submitOrder() {
    if (orderType === 'Remote Disconnect' && !confirmed) { warning('Confirmation Required', 'Please confirm authorization before proceeding'); return; }
    setSubmitting(true);
    setExecStep(0);
    let step = 0;
    const run = () => {
      step++;
      if (step >= EXEC_STEPS.length) {
        const newOrder: ServiceOrder = {
          id: `SO-${Date.now()}`,
          orderNo: generateOrderNo('SO', orders.length + 1),
          type: orderType,
          meterNo: meterNo || METER_POOL[orders.length % METER_POOL.length].meterNo,
          customerAccountNo: accountNo || `IQ-AC-${String(Math.floor(Math.random() * 90000) + 10000).padStart(8, '0')}`,
          customerName: randomIraqiName(Date.now() % 1000),
          reason,
          approvalStatus: 'Approved',
          executionStatus: 'Verified',
          currentStep: 'Verified',
          requestedBy: 'Ministry.Operator',
          approvedBy: 'Baghdad.Supervisor',
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          company: 'Baghdad Distribution Company',
          governorate: 'Baghdad',
          priority: 'Normal',
        };
        setOrders(prev => [newOrder, ...prev]);
        setSubmitting(false);
        setShowModal(false);
        setExecStep(-1);
        setConfirmed(false);
        setMeterNo('');
        setAccountNo('');
        success('Order Executed', `${newOrder.orderNo} — ${orderType} completed and verified`);
        return;
      }
      setExecStep(step);
      setTimeout(run, 1000);
    };
    setTimeout(run, 1000);
  }

  const columns = [
    { key: 'orderNo', header: 'Order No.', render: (o: ServiceOrder) => <span className="font-mono text-xs text-blue-300">{o.orderNo}</span> },
    { key: 'type', header: 'Type', render: (o: ServiceOrder) => <span className="text-xs font-medium text-white">{o.type}</span> },
    { key: 'meterNo', header: 'Meter No.', render: (o: ServiceOrder) => <span className="font-mono text-xs text-slate-400">{o.meterNo}</span> },
    { key: 'customerName', header: 'Customer', render: (o: ServiceOrder) => <span className="text-xs text-slate-300">{o.customerName}</span> },
    { key: 'reason', header: 'Reason', render: (o: ServiceOrder) => <span className="text-xs text-slate-400">{o.reason}</span> },
    {
      key: 'priority', header: 'Priority',
      render: (o: ServiceOrder) => (
        <Badge variant={o.priority === 'Urgent' ? 'severity' : 'default'}>{o.priority}</Badge>
      ),
    },
    { key: 'approvalStatus', header: 'Approval', render: (o: ServiceOrder) => <Badge variant="status">{o.approvalStatus}</Badge> },
    { key: 'executionStatus', header: 'Execution', render: (o: ServiceOrder) => <Badge variant="status">{o.executionStatus}</Badge> },
    { key: 'requestedBy', header: 'Requested By', render: (o: ServiceOrder) => <span className="text-xs text-slate-400">{o.requestedBy}</span> },
    { key: 'createdAt', header: 'Created At', render: (o: ServiceOrder) => <span className="text-xs text-slate-400">{relativeTime(o.createdAt)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (o: ServiceOrder) => (
        <div className="flex gap-1">
          {o.approvalStatus === 'Pending' && (
            <Button variant="success" size="sm" onClick={() => { setOrders(prev => prev.map(x => x.id === o.id ? { ...x, approvalStatus: 'Approved', executionStatus: 'Queued' } : x)); success('Approved', `${o.orderNo} approved`); }}>Approve</Button>
          )}
          {o.executionStatus === 'Failed' && (
            <Button variant="warning" size="sm" onClick={() => { setOrders(prev => prev.map(x => x.id === o.id ? { ...x, executionStatus: 'Queued' } : x)); info('Retry', `${o.orderNo} re-queued`); }}>Retry</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Remote Service Orders" description="Create, approve and track remote meter service commands via HES gateways" icon={Cpu} iconColor="text-blue-400">
        <Button variant="primary" icon={Plus} onClick={() => { setShowModal(true); setExecStep(-1); }}>New Service Order</Button>
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard title="Pending Approval" value={pendingApproval} icon={Clock} iconColor="text-amber-400" subtitle="Awaiting authorization" />
        <KpiCard title="Queued" value={queued} icon={Cpu} iconColor="text-blue-400" subtitle="Sent to HES queue" />
        <KpiCard title="Executed Today" value={executedToday} icon={CheckCircle} iconColor="text-emerald-400" subtitle="Successfully completed" />
        <KpiCard title="Failed" value={failed} icon={XCircle} iconColor="text-red-400" subtitle="Requiring retry or review" />
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
        <DataTable columns={columns} data={orders} pageSize={12} />
      </div>

      <Modal open={showModal} onClose={() => { if (!submitting) { setShowModal(false); setExecStep(-1); setConfirmed(false); } }} title="New Service Order" subtitle="Submit a remote command to a smart meter" size="lg">
        {execStep === -1 ? (
          <div className="space-y-4">
            <Select label="Service Type" options={ORDER_TYPES.map(t => ({ value: t, label: t }))} value={orderType} onChange={e => setOrderType(e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Meter No." placeholder="202655483637" value={meterNo} onChange={e => setMeterNo(e.target.value)} />
              <Input label="Customer Account No." placeholder="IQ-AC-XXXXXXXX" value={accountNo} onChange={e => setAccountNo(e.target.value)} />
            </div>
            <Select label="Reason" options={REASONS.map(r => ({ value: r, label: r }))} value={reason} onChange={e => setReason(e.target.value)} />
            <Select label="Approval Role" options={[{ value: 'supervisor', label: 'Company Supervisor' }, { value: 'manager', label: 'Billing Manager' }, { value: 'ministry', label: 'Ministry Operator' }]} value="supervisor" onChange={() => {}} />

            {orderType === 'Remote Disconnect' && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 text-red-400 font-medium text-sm">
                  <AlertTriangle size={14} />
                  Remote Disconnect Authorization Required
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-2 h-2 rounded-full bg-amber-400" />
                    Customer class check: Residential — standard disconnection applies
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-2 h-2 rounded-full bg-red-400" />
                    Outstanding balance check: IQD 1,240,000 overdue (&gt; 60 days)
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                    Meter communication status: Online — command deliverable
                  </div>
                </div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" />
                  <span className="text-xs text-slate-300">I confirm that this command is authorized and will be recorded in the audit trail.</span>
                </label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={submitOrder} loading={submitting}>Submit Order</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-sm font-medium text-white mb-4">Executing: {orderType}</div>
            {EXEC_STEPS.map((step, i) => (
              <div key={step} className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${i < execStep ? 'bg-emerald-500 border-emerald-500' : i === execStep ? 'border-blue-400 animate-pulse' : 'border-slate-600'}`}>
                  {i < execStep && <span className="text-white text-xs">✓</span>}
                  {i === execStep && <div className="w-2 h-2 rounded-full bg-blue-400" />}
                </div>
                <div>
                  <div className={`text-sm ${i < execStep ? 'text-emerald-400' : i === execStep ? 'text-blue-300 font-medium' : 'text-slate-600'}`}>{step}</div>
                  {i === execStep && <div className="text-xs text-slate-500">Processing...</div>}
                  {i < execStep && <div className="text-xs text-emerald-600">Completed</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
