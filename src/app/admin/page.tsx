'use client';
import { useState } from 'react';
import { Settings, Users, Shield, FileText, Database, AlertTriangle, CheckCircle, Edit, UserX, Building2, BarChart2, CreditCard, Wrench, Eye, Crown, Plus, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Select, Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { DISTRIBUTION_COMPANIES } from '@/data/companies';
import { formatDateTime, hoursAgo, randomIraqiName, seededRandom } from '@/lib/utils';

const CARD = 'bg-slate-800/50 border border-slate-700/50 rounded-lg p-4';
const INNER_ROW = 'px-3 py-2.5 bg-slate-800/60 rounded-lg border border-slate-700/30';

const TABS = ['Users', 'Roles & Permissions', 'Approval Policies', 'System Parameters', 'Data Retention'] as const;
type Tab = typeof TABS[number];

// Simulated users
const SIM_USERS = Array.from({ length: 10 }, (_, i) => {
  const seed = i * 73 + 11;
  const company = DISTRIBUTION_COMPANIES[Math.floor(seededRandom(seed) * 5)];
  const roles = ['Ministry Admin', 'Company Supervisor', 'VEE Analyst', 'Billing Manager', 'Field Engineer', 'Read-Only Viewer'];
  return {
    id: `USR-${i + 1}`,
    username: ['ministry.admin', 'baghdad.super', 'south.vee', 'billing.mgr', 'north.field', 'middle.analyst', 'medc.super', 'audit.viewer', 'field.eng1', 'readonly.user'][i],
    fullName: randomIraqiName(seed),
    role: roles[Math.floor(seededRandom(seed + 1) * roles.length)],
    company: company.shortName,
    status: seededRandom(seed + 2) < 0.8 ? 'Active' : 'Inactive',
    lastLogin: hoursAgo(seededRandom(seed + 3) * 168),
  };
});

const ROLES = [
  {
    id: 'R1', name: 'Ministry Admin', users: 2, level: 'Ministry',
    description: 'Full system authority for Ministry of Electricity oversight',
    icon: Crown,
    groups: [
      { label: 'System Access',   perms: ['Full read/write on all modules', 'System configuration', 'Audit log access'] },
      { label: 'User Management', perms: ['Create/suspend users', 'Role assignment', 'Password reset'] },
      { label: 'Operations',      perms: ['Remote disconnect/reconnect', 'Campaign authorization', 'Billing export approval'] },
    ],
  },
  {
    id: 'R2', name: 'Company Supervisor', users: 5, level: 'Company',
    description: 'Manages operations within assigned distribution company boundary',
    icon: Building2,
    groups: [
      { label: 'Data Access',  perms: ['Own company meters & data', 'Campaign management', 'VEE review'] },
      { label: 'Approvals',    perms: ['Service order approval', 'Billing export sign-off', 'Reconnect confirmation'] },
    ],
  },
  {
    id: 'R3', name: 'VEE Analyst', users: 8, level: 'Technical',
    description: 'Validates, estimates, and edits interval meter data',
    icon: BarChart2,
    groups: [
      { label: 'VEE Operations', perms: ['Exception review & disposition', 'Read estimation override', 'Approve/reject reads'] },
      { label: 'Billing Support', perms: ['Billing determinant review', 'Profile analysis access'] },
    ],
  },
  {
    id: 'R4', name: 'Billing Manager', users: 5, level: 'Billing',
    description: 'Controls billing batch lifecycle and CIS integration',
    icon: CreditCard,
    groups: [
      { label: 'Billing Control', perms: ['Batch management & scheduling', 'CIS export authorization', 'Billing report generation'] },
      { label: 'Approvals',       perms: ['Determinant final approval', 'Exception escalation review'] },
    ],
  },
  {
    id: 'R5', name: 'Field Engineer', users: 15, level: 'Field',
    description: 'Executes field operations and updates physical asset records',
    icon: Wrench,
    groups: [
      { label: 'Field Operations', perms: ['Work queue assignment & close', 'Field inspection reports', 'Meter status update'] },
      { label: 'Revenue Support',  perms: ['Revenue case status update', 'Tamper event acknowledgment'] },
    ],
  },
  {
    id: 'R6', name: 'Read-Only Viewer', users: 10, level: 'View',
    description: 'Observation access with no write permissions across modules',
    icon: Eye,
    groups: [
      { label: 'View Access', perms: ['Dashboards & KPI reports', 'Meter data & alarms (no action)', 'Export read-only reports'] },
    ],
  },
];

const APPROVAL_POLICIES = [
  { id: 'AP1', rule: 'Remote Disconnect', requirements: 'Company Supervisor approval + Customer balance check + 24h notice', approvalLevel: 'Company Supervisor', autoApprove: false, auditRequired: true },
  { id: 'AP2', rule: 'Remote Reconnect', requirements: 'Billing Manager confirmation of payment receipt', approvalLevel: 'Billing Manager', autoApprove: false, auditRequired: true },
  { id: 'AP3', rule: 'VEE Auto-Approve', requirements: 'Deviation < 5% from historical profile', approvalLevel: 'System (automated)', autoApprove: true, auditRequired: true },
  { id: 'AP4', rule: 'Billing Export', requirements: 'VEE completion + Readiness ≥ 85%', approvalLevel: 'Billing Manager', autoApprove: false, auditRequired: true },
  { id: 'AP5', rule: 'User Role Change', requirements: 'Ministry Admin authorization', approvalLevel: 'Ministry Admin', autoApprove: false, auditRequired: true },
  { id: 'AP6', rule: 'Revenue Case Escalation', requirements: 'Supervisor review + Case severity Critical/High', approvalLevel: 'Company Supervisor', autoApprove: false, auditRequired: true },
];

const SYS_PARAMS = [
  { id: 'SP1', parameter: 'Read Timeout (seconds)', value: '45', category: 'Communication', editable: true },
  { id: 'SP2', parameter: 'Max Retry Attempts', value: '3', category: 'Communication', editable: true },
  { id: 'SP3', parameter: 'VEE Auto-Approve Threshold (%)', value: '5.0', category: 'VEE', editable: true },
  { id: 'SP4', parameter: 'Billing Export Schedule', value: 'Monthly, Day 20 at 02:00', category: 'Billing', editable: true },
  { id: 'SP5', parameter: 'Tamper Alert Threshold (events)', value: '2', category: 'Revenue', editable: true },
  { id: 'SP6', parameter: 'Session Timeout (minutes)', value: '30', category: 'Security', editable: true },
  { id: 'SP7', parameter: 'Maximum Concurrent Campaigns', value: '5', category: 'Performance', editable: true },
  { id: 'SP8', parameter: 'Read Campaign Batch Size', value: '500', category: 'Performance', editable: true },
  { id: 'SP9', parameter: 'Audit Log Notification Email', value: 'mdms-audit@moe.gov.iq', category: 'Security', editable: true },
  { id: 'SP10', parameter: 'HES Sync Interval (minutes)', value: '15', category: 'Communication', editable: false },
];

const DATA_RETENTION = [
  { id: 'DR1', dataType: 'Interval Meter Data', retentionPeriod: '7 years', archivePolicy: 'Cold storage after 2 years', regulatoryBasis: 'MOE Regulation 2024-12' },
  { id: 'DR2', dataType: 'Billing Determinants', retentionPeriod: '10 years', archivePolicy: 'Online for 3 years, archive 7 years', regulatoryBasis: 'Finance Ministry Directive' },
  { id: 'DR3', dataType: 'Audit Logs', retentionPeriod: '5 years', archivePolicy: 'Always online', regulatoryBasis: 'Anti-Corruption Law 2019' },
  { id: 'DR4', dataType: 'VEE Exceptions', retentionPeriod: '5 years', archivePolicy: 'Archive after billing cycle close', regulatoryBasis: 'MOE Data Policy' },
  { id: 'DR5', dataType: 'Event & Alarm Records', retentionPeriod: '3 years', archivePolicy: 'Compress after 12 months', regulatoryBasis: 'Operational standard' },
  { id: 'DR6', dataType: 'Revenue Protection Cases', retentionPeriod: '7 years', archivePolicy: 'Online for active cases', regulatoryBasis: 'Legal proceedings standard' },
  { id: 'DR7', dataType: 'User Access Logs', retentionPeriod: '3 years', archivePolicy: 'Archive after 1 year', regulatoryBasis: 'Cybersecurity directive' },
];

type UserRow = typeof SIM_USERS[0];

const ROLE_OPTIONS = ['Ministry Admin', 'Company Supervisor', 'VEE Analyst', 'Billing Manager', 'Field Engineer', 'Read-Only Viewer'];

const emptyUserForm = () => ({ username: '', fullName: '', email: '', role: 'Read-Only Viewer', company: DISTRIBUTION_COMPANIES[0].shortName, status: 'Active' as 'Active' | 'Inactive' });

export default function AdminPage() {
  const { success, info, warning } = useToast();
  const [activeTab, setActiveTab] = useState<Tab>('Users');
  const [users, setUsers] = useState(SIM_USERS);
  const [editingParam, setEditingParam] = useState<string | null>(null);
  const [paramValues, setParamValues] = useState<Record<string, string>>(Object.fromEntries(SYS_PARAMS.map(p => [p.id, p.value])));

  // User modals
  const [showAddUser, setShowAddUser]           = useState(false);
  const [editingUser, setEditingUser]           = useState<UserRow | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<UserRow | null>(null);
  const [userForm, setUserForm]                 = useState(emptyUserForm());
  const [savingUser, setSavingUser]             = useState(false);
  const [userFormError, setUserFormError]       = useState('');

  // Role permission editor
  const [editingRole, setEditingRole]   = useState<typeof ROLES[0] | null>(null);
  const [rolePerms, setRolePerms]       = useState<string[]>([]);
  const [savingRole, setSavingRole]     = useState(false);

  function openAddUser() { setUserForm(emptyUserForm()); setUserFormError(''); setShowAddUser(true); }

  function openEditUser(u: UserRow) { setUserForm({ username: u.username, fullName: u.fullName, email: `${u.username}@moe.gov.iq`, role: u.role, company: u.company, status: u.status as 'Active' | 'Inactive' }); setUserFormError(''); setEditingUser(u); }

  function submitUserForm(isEdit: boolean) {
    if (!userForm.username.trim()) { setUserFormError('Username is required'); return; }
    if (!userForm.fullName.trim()) { setUserFormError('Full name is required'); return; }
    setSavingUser(true);
    setTimeout(() => {
      setSavingUser(false);
      if (isEdit && editingUser) {
        setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...userForm } : u));
        setEditingUser(null);
        success('User Updated', `${userForm.fullName} account has been updated`);
      } else {
        const newUser = { id: `USR-${Date.now()}`, ...userForm, lastLogin: new Date().toISOString() };
        setUsers(prev => [newUser, ...prev]);
        setShowAddUser(false);
        success('User Created', `${userForm.fullName} account created successfully`);
      }
    }, 900);
  }

  function confirmToggleUser() {
    if (!confirmDeactivate) return;
    const u = confirmDeactivate;
    setUsers(prev => prev.map(x => x.id === u.id ? { ...x, status: x.status === 'Active' ? 'Inactive' : 'Active' } : x));
    if (u.status === 'Active') { warning('User Deactivated', `${u.fullName} account suspended`); }
    else { success('User Activated', `${u.fullName} account re-activated`); }
    setConfirmDeactivate(null);
  }

  function openEditRole(role: typeof ROLES[0]) {
    setEditingRole(role);
    setRolePerms(role.groups.flatMap(g => g.perms));
  }

  function saveRolePerms() {
    setSavingRole(true);
    setTimeout(() => { setSavingRole(false); setEditingRole(null); success('Permissions Saved', `${editingRole?.name} permissions updated`); }, 800);
  }

  const UserFormFields = ({ isEdit }: { isEdit: boolean }) => (
    <div className="space-y-3">
      {userFormError && <div className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{userFormError}</div>}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Username *</label>
          <Input value={userForm.username} onChange={e => setUserForm(f => ({ ...f, username: e.target.value }))} placeholder="e.g. john.smith" disabled={isEdit} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Email</label>
          <Input value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} placeholder="user@moe.gov.iq" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">Full Name *</label>
        <Input value={userForm.fullName} onChange={e => setUserForm(f => ({ ...f, fullName: e.target.value }))} placeholder="Full name" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Role</label>
          <Select options={ROLE_OPTIONS.map(r => ({ value: r, label: r }))} value={userForm.role} onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))} />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Company</label>
          <Select options={DISTRIBUTION_COMPANIES.map(c => ({ value: c.shortName, label: c.shortName }))} value={userForm.company} onChange={e => setUserForm(f => ({ ...f, company: e.target.value }))} />
        </div>
      </div>
      {isEdit && (
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Status</label>
          <Select options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} value={userForm.status} onChange={e => setUserForm(f => ({ ...f, status: e.target.value as 'Active' | 'Inactive' }))} />
        </div>
      )}
      <div className="flex gap-2 pt-2">
        <Button variant="primary" loading={savingUser} onClick={() => submitUserForm(isEdit)} className="flex-1">
          {isEdit ? 'Save Changes' : 'Create User'}
        </Button>
        <Button variant="ghost" onClick={() => { isEdit ? setEditingUser(null) : setShowAddUser(false); }}>Cancel</Button>
      </div>
    </div>
  );

  const userColumns = [
    { key: 'username', header: 'Username', render: (u: UserRow) => <span className="font-mono text-xs text-blue-300">{u.username}</span> },
    { key: 'fullName', header: 'Full Name', render: (u: UserRow) => <span className="text-xs font-medium text-white">{u.fullName}</span> },
    { key: 'role', header: 'Role', render: (u: UserRow) => <Badge>{u.role}</Badge> },
    { key: 'company', header: 'Company', render: (u: UserRow) => <span className="text-xs text-slate-400">{u.company}</span> },
    { key: 'status', header: 'Status', render: (u: UserRow) => <Badge variant="status">{u.status}</Badge> },
    { key: 'lastLogin', header: 'Last Login', render: (u: UserRow) => <span className="text-xs text-slate-400">{formatDateTime(u.lastLogin)}</span> },
    {
      key: 'actions', header: 'Actions',
      render: (u: UserRow) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" icon={Edit} onClick={() => openEditUser(u)}>Edit</Button>
          <Button variant={u.status === 'Active' ? 'danger' : 'success'} size="sm" icon={UserX} onClick={() => setConfirmDeactivate(u)}>
            {u.status === 'Active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  const levelColor = (l: string) => {
    if (l === 'Ministry') return 'text-red-400 bg-red-400/10 border-red-400/20';
    if (l === 'Company') return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
    if (l === 'Technical') return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
    if (l === 'Billing') return 'text-teal-400 bg-teal-400/10 border-teal-400/20';
    if (l === 'Field') return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    return 'text-slate-400 bg-slate-700/50 border-slate-600/30';
  };

  return (
    <div className="space-y-6">
      <PageHeader title="System Administration" description="User management, role configuration, system parameters and data governance" icon={Settings} iconColor="text-slate-400" />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-700/50 overflow-x-auto">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === tab ? 'border-blue-400 text-blue-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}>
            {tab === 'Users' && <Users size={12} className="inline mr-1.5" />}
            {tab === 'Roles & Permissions' && <Shield size={12} className="inline mr-1.5" />}
            {tab === 'Approval Policies' && <FileText size={12} className="inline mr-1.5" />}
            {tab === 'System Parameters' && <Settings size={12} className="inline mr-1.5" />}
            {tab === 'Data Retention' && <Database size={12} className="inline mr-1.5" />}
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'Users' && (
        <div className={CARD}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">System Users</h3>
              <p className="text-xs text-slate-500 mt-0.5">{users.length} accounts across distribution companies</p>
            </div>
            <Button variant="primary" size="sm" icon={Plus} onClick={openAddUser}>Add User</Button>
          </div>
          <DataTable columns={userColumns} data={users} pageSize={10} />
        </div>
      )}

      {activeTab === 'Roles & Permissions' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            {ROLES.length} predefined roles · {ROLES.reduce((s, r) => s + r.users, 0)} users assigned nationwide
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLES.map(role => {
              const RoleIcon = role.icon;
              return (
                <div key={role.id} className={CARD}>
                  <div className="flex items-start gap-3 pb-4 mb-4 border-b border-slate-700/40">
                    <div className={`p-2 rounded-lg border ${levelColor(role.level)} shrink-0`}>
                      <RoleIcon size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">{role.name}</h3>
                        <span className="text-xs text-slate-500 shrink-0">{role.users} users</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{role.description}</p>
                      <span className={`inline-flex items-center mt-2 px-2 py-0.5 rounded text-[10px] font-semibold border ${levelColor(role.level)}`}>
                        {role.level}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {role.groups.map((group, gi) => (
                      <div key={gi} className={INNER_ROW}>
                        <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">{group.label}</div>
                        <div className="space-y-1.5">
                          {group.perms.map((perm, pi) => (
                            <div key={pi} className="flex items-center gap-2 text-xs text-slate-300">
                              <CheckCircle size={10} className="text-emerald-400 shrink-0" />
                              {perm}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-700/40 flex justify-end">
                    <Button variant="ghost" size="sm" icon={Edit} onClick={() => openEditRole(role)}>
                      Edit Permissions
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'Approval Policies' && (
        <div className={CARD}>
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-white">Authorization Rules</h3>
            <p className="text-xs text-slate-500 mt-0.5">Approval requirements for critical MDMS operations</p>
          </div>
          <div className="space-y-1.5">
            {APPROVAL_POLICIES.map(policy => (
              <div key={policy.id} className={INNER_ROW}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white">{policy.rule}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{policy.requirements}</div>
                  </div>
                  <div className="flex gap-1.5 flex-shrink-0 flex-wrap justify-end">
                    {policy.autoApprove && <Badge variant="status">Auto-Approve</Badge>}
                    {policy.auditRequired && <Badge>Audit Required</Badge>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <Shield size={10} className="shrink-0" />
                  <span>Authorization: <span className="text-slate-300 font-medium">{policy.approvalLevel}</span></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'System Parameters' && (
        <div className={CARD}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Configuration Parameters</h3>
              <p className="text-xs text-slate-500 mt-0.5">{SYS_PARAMS.length} platform settings by category</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-1.5 shrink-0">
              <AlertTriangle size={11} />
              Changes take effect on next system restart
            </div>
          </div>
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Parameter</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Value</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {SYS_PARAMS.map((param, i) => (
                  <tr key={param.id} className={`border-b border-slate-700/30 ${i % 2 === 0 ? '' : 'bg-slate-800/30'}`}>
                    <td className="px-3 py-2.5 text-xs text-white font-medium">{param.parameter}</td>
                    <td className="px-3 py-2.5"><Badge>{param.category}</Badge></td>
                    <td className="px-3 py-2.5">
                      {editingParam === param.id ? (
                        <Input value={paramValues[param.id]} onChange={e => setParamValues(prev => ({ ...prev, [param.id]: e.target.value }))} className="w-48" />
                      ) : (
                        <span className="font-mono text-xs text-slate-300">{paramValues[param.id]}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {param.editable && (
                        editingParam === param.id ? (
                          <div className="flex gap-1">
                            <Button variant="success" size="sm" onClick={() => { setEditingParam(null); success('Saved', `${param.parameter} updated to ${paramValues[param.id]}`); }}>Save</Button>
                            <Button variant="ghost" size="sm" onClick={() => setEditingParam(null)}>Cancel</Button>
                          </div>
                        ) : (
                          <Button variant="ghost" size="sm" icon={Edit} onClick={() => setEditingParam(param.id)}>Edit</Button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'Data Retention' && (
        <div className={CARD}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Data Retention Policies</h3>
            <p className="text-xs text-slate-500 mt-0.5">Regulatory retention and archive rules by data category</p>
          </div>
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Data Type</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Retention Period</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Archive Policy</th>
                  <th className="text-left px-3 py-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Regulatory Basis</th>
                </tr>
              </thead>
              <tbody>
                {DATA_RETENTION.map((dr, i) => (
                  <tr key={dr.id} className={`border-b border-slate-700/30 ${i % 2 === 0 ? '' : 'bg-slate-800/30'}`}>
                    <td className="px-3 py-2.5 text-xs font-medium text-white">{dr.dataType}</td>
                    <td className="px-3 py-2.5"><span className="text-xs text-emerald-400 font-medium">{dr.retentionPeriod}</span></td>
                    <td className="px-3 py-2.5 text-xs text-slate-300">{dr.archivePolicy}</td>
                    <td className="px-3 py-2.5 text-[10px] text-slate-500">{dr.regulatoryBasis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* ── Modals ── */}

      {/* Add User */}
      <Modal open={showAddUser} onClose={() => setShowAddUser(false)} title="Add New User" subtitle="Create a system account with role-based permissions" size="md">
        <UserFormFields isEdit={false} />
      </Modal>

      {/* Edit User */}
      <Modal open={!!editingUser} onClose={() => setEditingUser(null)} title="Edit User" subtitle={editingUser?.username} size="md">
        <UserFormFields isEdit={true} />
      </Modal>

      {/* Confirm Deactivate / Activate */}
      <Modal open={!!confirmDeactivate} onClose={() => setConfirmDeactivate(null)} title={confirmDeactivate?.status === 'Active' ? 'Deactivate User Account' : 'Activate User Account'} size="sm">
        {confirmDeactivate && (
          <div className="space-y-4">
            <div className={`flex items-start gap-3 p-3 rounded-lg border ${confirmDeactivate.status === 'Active' ? 'bg-red-500/8 border-red-500/20' : 'bg-emerald-500/8 border-emerald-500/20'}`}>
              <AlertTriangle size={14} className={confirmDeactivate.status === 'Active' ? 'text-red-400 mt-0.5' : 'text-emerald-400 mt-0.5'} />
              <p className="text-xs text-slate-300 leading-relaxed">
                {confirmDeactivate.status === 'Active'
                  ? `This will immediately suspend ${confirmDeactivate.fullName}'s access. They will be signed out of all active sessions.`
                  : `This will restore ${confirmDeactivate.fullName}'s access to the system with their existing role and permissions.`}
              </p>
            </div>
            <div className="bg-slate-800/60 rounded-lg border border-slate-700/30 divide-y divide-slate-700/20">
              {[['User', confirmDeactivate.fullName], ['Username', confirmDeactivate.username], ['Role', confirmDeactivate.role], ['Company', confirmDeactivate.company]].map(([k, v]) => (
                <div key={k} className="flex justify-between px-3 py-2 text-xs"><span className="text-slate-400">{k}</span><span className="text-white font-medium">{v}</span></div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant={confirmDeactivate.status === 'Active' ? 'danger' : 'success'} className="flex-1" onClick={confirmToggleUser}>
                {confirmDeactivate.status === 'Active' ? 'Deactivate Account' : 'Activate Account'}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDeactivate(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Role Permissions */}
      <Modal open={!!editingRole} onClose={() => setEditingRole(null)} title="Edit Permissions" subtitle={editingRole?.name} size="md">
        {editingRole && (
          <div className="space-y-4">
            <p className="text-xs text-slate-400">{editingRole.description}</p>
            {editingRole.groups.map(group => (
              <div key={group.label}>
                <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">{group.label}</div>
                <div className="space-y-2">
                  {group.perms.map(perm => (
                    <label key={perm} className="flex items-center gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={rolePerms.includes(perm)}
                        onChange={e => setRolePerms(prev => e.target.checked ? [...prev, perm] : prev.filter(p => p !== perm))}
                        className="w-3.5 h-3.5 accent-blue-600 rounded"
                      />
                      <span className="text-sm text-slate-300 group-hover:text-white transition-colors">{perm}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <Button variant="primary" loading={savingRole} onClick={saveRolePerms} className="flex-1">Save Permissions</Button>
              <Button variant="ghost" onClick={() => setEditingRole(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
