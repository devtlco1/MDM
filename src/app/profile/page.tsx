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
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';

const PERMISSIONS_SUMMARY = [
  { group: 'System Access',   items: ['Full read/write on all modules', 'System configuration', 'Audit log access'] },
  { group: 'User Management', items: ['Create/suspend users', 'Role assignment', 'Password reset'] },
  { group: 'Operations',      items: ['Remote disconnect/reconnect', 'Campaign authorization', 'Billing export approval'] },
];

const SESSION_LOG = [
  { action: 'Sign in', device: 'Chrome · macOS', time: '19 May 2026 · 08:14', location: 'Baghdad, Iraq', current: true },
  { action: 'Sign in', device: 'Chrome · macOS', time: '18 May 2026 · 09:02', location: 'Baghdad, Iraq', current: false },
  { action: 'Sign in', device: 'Safari · iOS',   time: '17 May 2026 · 17:45', location: 'Baghdad, Iraq', current: false },
];

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') ?? 'profile';
  const { success, error: toastError, warning } = useToast();

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass]         = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const [displayName, setDisplayName] = useState('Ministry Operator');
  const [emailVal, setEmailVal]       = useState('ministry.operator@moe.gov.iq');
  const [saving, setSaving]           = useState(false);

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
    { id: 'profile',  label: 'Profile' },
    { id: 'settings', label: 'Account Settings' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Back button */}
      <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => router.push('/')}>
        Back to Dashboard
      </Button>

      <PageHeader
        title="My Profile"
        description="Ministry of Electricity · National MDMS Operator Account"
        icon={User}
        iconColor="text-blue-400"
      />

      {/* Identity card */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
        <div className="flex items-start gap-5">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-bold text-white shrink-0 shadow-lg"
            style={{ background: 'linear-gradient(135deg, #2563EB, #1e40af)' }}
          >
            MO
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-white">{displayName}</h2>
            <p className="text-xs text-slate-400 mt-0.5">MOE · Ministry Admin Role</p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <Badge variant="status">Active</Badge>
              <Badge>Ministry Admin</Badge>
              <Badge>Full Access</Badge>
            </div>
          </div>
          <div className="text-right shrink-0 hidden sm:block">
            <div className="text-[10px] text-slate-500">Account ID</div>
            <div className="font-mono text-xs text-blue-400 mt-0.5">USR-MOE-001</div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-700/40 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {[
            { icon: Building2, label: 'Organization', value: 'Ministry of Electricity' },
            { icon: Mail,      label: 'Email',        value: 'ministry.operator@moe.gov.iq' },
            { icon: Clock,     label: 'Last Login',   value: '19 May 2026 · 08:14' },
            { icon: Activity,  label: 'Sessions',     value: '3 active sessions' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-2">
              <Icon size={12} className="text-slate-500 mt-0.5 shrink-0" />
              <div>
                <div className="text-slate-500">{label}</div>
                <div className="text-white font-medium truncate max-w-[140px]">{value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-700/50">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => router.push(`/profile?tab=${tab.id}`)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.id ? 'border-blue-400 text-blue-300' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile tab */}
      {activeTab === 'profile' && (
        <div className="space-y-4">
          {/* Permissions */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield size={14} className="text-blue-400" />
              <h3 className="text-sm font-semibold text-white">Permissions Summary</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

          {/* Session log */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Clock size={14} className="text-slate-400" />
              <h3 className="text-sm font-semibold text-white">Recent Sessions</h3>
            </div>
            <div className="space-y-2">
              {SESSION_LOG.map((s, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-slate-700/30" style={{ background: s.current ? 'rgba(37,99,235,0.05)' : 'rgba(23,32,51,0.3)' }}>
                  <div className={`w-2 h-2 rounded-full shrink-0 ${s.current ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-white">{s.device}</div>
                    <div className="text-[10px] text-slate-500">{s.location} · {s.time}</div>
                  </div>
                  {s.current && <Badge variant="status">Current</Badge>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings tab */}
      {activeTab === 'settings' && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white mb-4">Account Settings</h3>
          <div className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="mdms-login-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
              <input
                type="email"
                value={emailVal}
                onChange={e => setEmailVal(e.target.value)}
                className="mdms-login-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Organization</label>
              <input
                type="text"
                value="Ministry of Electricity · Republic of Iraq"
                disabled
                className="mdms-login-input opacity-60 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Role</label>
              <input
                type="text"
                value="Ministry Admin"
                disabled
                className="mdms-login-input opacity-60 cursor-not-allowed"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="primary" loading={saving} onClick={handleSaveSettings}>Save Changes</Button>
              <Button variant="ghost" onClick={() => { setDisplayName('Ministry Operator'); setEmailVal('ministry.operator@moe.gov.iq'); }}>Reset</Button>
            </div>
          </div>
        </div>
      )}

      {/* Security tab */}
      {activeTab === 'security' && (
        <div className="space-y-4">
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Key size={14} className="text-slate-400" />
              <h3 className="text-sm font-semibold text-white">Password & Authentication</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-800/60 rounded-lg border border-slate-700/30">
                <div className="flex items-start gap-3">
                  <Lock size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-white">Password</div>
                    <div className="text-[10px] text-slate-500">Last changed 30 days ago</div>
                  </div>
                </div>
                <Button variant="secondary" size="sm" icon={Key} onClick={() => setShowPasswordModal(true)}>Change Password</Button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-800/60 rounded-lg border border-slate-700/30">
                <div className="flex items-start gap-3">
                  <Shield size={14} className="text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-white">Two-Factor Authentication</div>
                    <div className="text-[10px] text-slate-500">Adds an extra layer of security</div>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => success('2FA', 'Two-factor authentication setup initiated — check your email')}>Enable 2FA</Button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-800/60 rounded-lg border border-slate-700/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={14} className="text-amber-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-white">Sign Out All Sessions</div>
                    <div className="text-[10px] text-slate-500">Revoke access on all other devices</div>
                  </div>
                </div>
                <Button variant="danger" size="sm" onClick={() => warning('Sessions Revoked', 'All other sessions have been signed out')}>Sign Out Others</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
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
            { label: 'New Password',     value: newPass,     set: setNewPass,     show: showNew,     toggleShow: () => setShowNew(v => !v) },
            { label: 'Confirm New Password', value: confirmPass, set: setConfirmPass, show: showNew, toggleShow: () => setShowNew(v => !v) },
          ].map(field => (
            <div key={field.label}>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">{field.label}</label>
              <div className="relative">
                <input
                  type={field.show ? 'text' : 'password'}
                  value={field.value}
                  onChange={e => field.set(e.target.value)}
                  className="mdms-login-input pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={field.toggleShow}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-faint)' }}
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
