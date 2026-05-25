'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import {
  ArrowLeft, User, Shield, Building2, Mail, Clock, CheckCircle,
  Lock, Key, Activity, Eye, EyeOff, AlertTriangle,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { cn, formatDateTime, hoursAgo } from '@/lib/utils';

const SESSION_LOG = [
  { action: 'Sign in', device: 'Chrome · macOS', time: formatDateTime(hoursAgo(2)), location: 'Baghdad, Iraq', current: true },
  { action: 'Sign in', device: 'Chrome · macOS', time: formatDateTime(hoursAgo(28)), location: 'Baghdad, Iraq', current: false },
  { action: 'Sign in', device: 'Safari · iOS', time: formatDateTime(hoursAgo(52)), location: 'Baghdad, Iraq', current: false },
];

const PERMISSIONS_SUMMARY = [
  { group: 'System Access', items: ['Full read/write on all modules', 'System configuration', 'Audit log access'] },
  { group: 'User Management', items: ['Create/suspend users', 'Role assignment', 'Password reset'] },
  { group: 'Operations', items: ['Remote disconnect/reconnect', 'Campaign authorization', 'Billing export approval'] },
];

const CARD = 'bg-slate-800/50 border border-slate-700/50 rounded-lg p-4';

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') ?? 'profile';
  const { success, error: toastError, warning } = useToast();

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const [displayName, setDisplayName] = useState('Ministry Operator');
  const [emailVal, setEmailVal] = useState('ministry.operator@moe.gov.iq');
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = () => {
    if (!currentPass) { warning('Required', 'Enter your current password'); return; }
    if (newPass.length < 8) { warning('Too Short', 'New password must be at least 8 characters'); return; }
    if (newPass !== confirmPass) { toastError('Mismatch', 'New password and confirmation do not match'); return; }
    setChangingPass(true);
    setTimeout(() => {
      setChangingPass(false);
      setShowPasswordModal(false);
      setCurrentPass(''); setNewPass(''); setConfirmPass('');
      success('Password Changed', 'Your password has been updated successfully');
    }, 1200);
  };

  const handleSaveSettings = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      success('Settings Saved', 'Your account settings have been updated');
    }, 900);
  };

  const TABS = [
    { id: 'profile', label: 'Profile' },
    { id: 'settings', label: 'Account Settings' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => router.push('/')}>
        Back to Dashboard
      </Button>

      <PageHeader
        title="My Profile"
        description="Ministry of Electricity · National MDMS Operator Account"
        icon={User}
        iconColor="text-blue-400"
      />

      {/* Identity */}
      <div className={CARD}>
        <div className="flex flex-col sm:flex-row sm:items-start gap-4">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div className="w-14 h-14 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-lg font-bold text-blue-300 shrink-0">
              MO
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-semibold text-white">{displayName}</h2>
              <p className="text-xs text-slate-500 mt-0.5">MOE · Ministry Admin Role</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <Badge variant="status">Active</Badge>
                <Badge>Ministry Admin</Badge>
                <Badge>Full Access</Badge>
              </div>
            </div>
          </div>
          <div className="sm:text-right shrink-0 sm:pl-4 sm:border-l sm:border-slate-700/40">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest">Account ID</div>
            <div className="font-mono text-xs text-blue-400 mt-0.5">USR-MOE-001</div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-700/40 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { icon: Building2, label: 'Organization', value: 'Ministry of Electricity' },
            { icon: Mail, label: 'Email', value: 'ministry.operator@moe.gov.iq' },
            { icon: Clock, label: 'Last Login', value: formatDateTime(hoursAgo(2)) },
            { icon: Activity, label: 'Sessions', value: '3 active sessions' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-3 py-2.5 bg-slate-800/60 rounded-lg border border-slate-700/30">
              <div className="flex items-center gap-1.5 mb-1">
                <Icon size={11} className="text-slate-500 shrink-0" />
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">{label}</span>
              </div>
              <div className="text-xs font-medium text-white truncate">{value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-700/50 overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => router.push(`/profile?tab=${tab.id}`)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === tab.id ? 'border-blue-400 text-blue-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={CARD}>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-white">Permissions Summary</h3>
              <p className="text-xs text-slate-500 mt-0.5">Role-based access for Ministry Admin</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
              {PERMISSIONS_SUMMARY.map(group => (
                <div key={group.group}>
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">{group.group}</div>
                  <div className="space-y-1.5">
                    {group.items.map(item => (
                      <div key={item} className="flex items-center gap-2 text-xs text-slate-300">
                        <CheckCircle size={10} className="text-emerald-400 shrink-0" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={CARD}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Recent Sessions</h3>
                <p className="text-xs text-slate-500 mt-0.5">Sign-in activity for this account</p>
              </div>
              <span className="text-xs text-slate-500">{SESSION_LOG.length} sessions</span>
            </div>
            <div className="space-y-1.5">
              {SESSION_LOG.map((s, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border ${
                    s.current
                      ? 'bg-blue-500/5 border-blue-500/20'
                      : 'bg-slate-800/60 border-slate-700/30'
                  }`}
                >
                  <div className={`w-1.5 h-8 rounded-full shrink-0 ${s.current ? 'bg-emerald-400' : 'bg-slate-600'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white">{s.device}</div>
                    <div className="text-[10px] text-slate-500">{s.location} · {s.time}</div>
                  </div>
                  {s.current && <Badge variant="status">Current</Badge>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className={CARD}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Account Settings</h3>
            <p className="text-xs text-slate-500 mt-0.5">Update display name and contact details</p>
          </div>
          <div className="space-y-4 max-w-lg">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Display Name</label>
              <Input value={displayName} onChange={e => setDisplayName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Email Address</label>
              <Input type="email" value={emailVal} onChange={e => setEmailVal(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Organization</label>
              <Input value="Ministry of Electricity · Republic of Iraq" disabled />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Role</label>
              <Input value="Ministry Admin" disabled />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="primary" loading={saving} onClick={handleSaveSettings}>Save Changes</Button>
              <Button variant="ghost" onClick={() => { setDisplayName('Ministry Operator'); setEmailVal('ministry.operator@moe.gov.iq'); }}>Reset</Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className={CARD}>
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Password & Authentication</h3>
            <p className="text-xs text-slate-500 mt-0.5">Credentials and session security</p>
          </div>
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3 py-2.5 bg-slate-800/60 rounded-lg border border-slate-700/30">
              <div className="flex items-start gap-3">
                <Lock size={14} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Password</div>
                  <div className="text-[10px] text-slate-500">Last changed 30 days ago</div>
                </div>
              </div>
              <Button variant="secondary" size="sm" icon={Key} onClick={() => setShowPasswordModal(true)}>Change Password</Button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3 py-2.5 bg-slate-800/60 rounded-lg border border-slate-700/30">
              <div className="flex items-start gap-3">
                <Shield size={14} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Two-Factor Authentication</div>
                  <div className="text-[10px] text-slate-500">Adds an extra layer of security</div>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => success('2FA', 'Two-factor authentication setup initiated — check your email')}>Enable 2FA</Button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3 py-2.5 bg-slate-800/60 rounded-lg border border-slate-700/30">
              <div className="flex items-start gap-3">
                <AlertTriangle size={14} className="text-amber-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-white">Sign Out All Sessions</div>
                  <div className="text-[10px] text-slate-500">Revoke access on all other devices</div>
                </div>
              </div>
              <Button variant="danger" size="sm" onClick={() => warning('Sessions Revoked', 'All other sessions have been signed out')}>Sign Out Others</Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={showPasswordModal}
        onClose={() => { setShowPasswordModal(false); setCurrentPass(''); setNewPass(''); setConfirmPass(''); }}
        title="Change Password"
        subtitle="Choose a strong password for your account"
        size="sm"
      >
        <div className="space-y-4">
          {[
            { label: 'Current Password', value: currentPass, set: setCurrentPass, show: showCurrent, toggleShow: () => setShowCurrent(v => !v) },
            { label: 'New Password', value: newPass, set: setNewPass, show: showNew, toggleShow: () => setShowNew(v => !v) },
            { label: 'Confirm New Password', value: confirmPass, set: setConfirmPass, show: showNew, toggleShow: () => setShowNew(v => !v) },
          ].map(field => (
            <div key={field.label}>
              <label className="block text-xs font-medium text-slate-400 mb-1">{field.label}</label>
              <div className="relative">
                <input
                  type={field.show ? 'text' : 'password'}
                  value={field.value}
                  onChange={e => field.set(e.target.value)}
                  placeholder="••••••••"
                  className={cn(
                    'w-full bg-slate-800 border border-slate-700 text-slate-300 rounded-md px-3 py-2 pr-10 text-sm',
                    'focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 placeholder:text-slate-600',
                  )}
                />
                <button
                  type="button"
                  onClick={field.toggleShow}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {field.show ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          ))}
          {newPass && newPass.length < 8 && (
            <p className="text-[11px] text-amber-400">Password must be at least 8 characters</p>
          )}
          <div className="flex gap-2 pt-2">
            <Button variant="primary" loading={changingPass} onClick={handlePasswordChange} className="flex-1">
              Update Password
            </Button>
            <Button variant="ghost" onClick={() => { setShowPasswordModal(false); setCurrentPass(''); setNewPass(''); setConfirmPass(''); }}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileContent />
    </Suspense>
  );
}
