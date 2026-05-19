'use client';
import { useState } from 'react';
import { Eye, EyeOff, Shield, Zap, Activity, Database, Lock } from 'lucide-react';

function HexLogoMark({ size = 80 }: { size?: number }) {
  const hex = (r: number) => {
    const s = (r * 0.866).toFixed(2);
    const h = (r * 0.5).toFixed(2);
    return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
  };
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" fill="none" aria-hidden="true">
      {[28, 23, 18, 13, 8, 4].map((r, i) => (
        <polygon
          key={r}
          points={hex(r)}
          stroke="white"
          strokeWidth="1.5"
          fill="none"
          opacity={parseFloat((0.95 - i * 0.1).toFixed(2))}
        />
      ))}
    </svg>
  );
}

const PILLARS = [
  { icon: Zap,      label: 'Energy Metering',       sub: '98,687 smart meters' },
  { icon: Activity, label: 'Read Campaigns',         sub: '96.4% last cycle success' },
  { icon: Database, label: 'VEE & Billing Engine',   sub: 'Real-time validation' },
  { icon: Shield,   label: 'Secure Government Platform', sub: 'Ministry-grade access control' },
];

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [form, setForm] = useState({ username: '', password: '', remember: false });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => { window.location.href = '/'; }, 1200);
  };

  return (
    <div className="min-h-screen flex" style={{ background: '#0B1220' }}>

      {/* ── LEFT: Branded hero ── */}
      <div
        className="hidden lg:flex lg:w-[58%] relative flex-col justify-between p-12 overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #080e1a 0%, #0f1b2f 55%, #172033 100%)' }}
      >
        {/* Hex-grid pattern */}
        <div className="absolute inset-0" style={{ opacity: 0.035 }} aria-hidden>
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="hpat" x="0" y="0" width="70" height="60" patternUnits="userSpaceOnUse">
                <polygon points="35,2 67,20 67,40 35,58 3,40 3,20"
                  stroke="white" strokeWidth="0.6" fill="none" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hpat)" />
          </svg>
        </div>

        {/* Subtle blue glow accent */}
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.12) 0%, transparent 70%)' }}
          aria-hidden
        />

        {/* Top: Logo + system name */}
        <div className="relative">
          <div className="flex items-center gap-5 mb-10">
            <HexLogoMark size={78} />
            <div>
              <div className="text-[10px] font-semibold tracking-[0.22em] uppercase mb-1.5"
                style={{ color: '#60a5fa' }}>
                Ministry of Electricity · Republic of Iraq
              </div>
              <h1 className="text-[1.65rem] font-bold tracking-tight leading-tight" style={{ color: '#f8fafc' }}>
                Iraq National MDMS
              </h1>
              <div className="text-sm mt-0.5" style={{ color: '#64748b' }}>
                Meter Data Management System
              </div>
            </div>
          </div>

          <div className="pl-5 mb-10" style={{ borderLeft: '2px solid rgba(37,99,235,0.5)' }}>
            <p className="text-sm leading-relaxed max-w-xs" style={{ color: '#94a3b8' }}>
              National smart metering command and control platform — connecting all electricity distribution companies across the 18 governorates of the Republic of Iraq.
            </p>
          </div>

          {/* Feature pillars */}
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {PILLARS.map(({ icon: Icon, label, sub }) => (
              <div
                key={label}
                className="flex items-start gap-2.5 p-3 rounded-lg"
                style={{ border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)' }}
              >
                <div className="p-1.5 rounded shrink-0" style={{ background: 'rgba(37,99,235,0.12)' }}>
                  <Icon size={13} style={{ color: '#60a5fa' }} />
                </div>
                <div>
                  <div className="text-xs font-medium" style={{ color: '#e2e8f0' }}>{label}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#475569' }}>{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: system status */}
        <div className="relative">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-px flex-1" style={{ background: 'rgba(51,65,85,0.5)' }} />
            <span className="text-[10px] tracking-widest uppercase" style={{ color: '#334155' }}>Operational Status</span>
            <div className="h-px flex-1" style={{ background: 'rgba(51,65,85,0.5)' }} />
          </div>
          <div className="flex items-center gap-5 text-xs" style={{ color: '#475569' }}>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#00D4A6' }} />
              System Operational
            </div>
            <span>8 Distribution Companies</span>
            <span>18 Governorates</span>
            <span className="ml-auto">MDMS v2.4.1</span>
          </div>
        </div>
      </div>

      {/* ── RIGHT: Login form ── */}
      <div
        className="flex-1 flex items-center justify-center p-8"
        style={{ background: '#0f1b2f' }}
      >
        <div className="w-full max-w-[340px]">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <HexLogoMark size={48} />
            <div>
              <div className="text-sm font-bold" style={{ color: '#f8fafc' }}>Iraq National MDMS</div>
              <div className="text-[10px]" style={{ color: '#64748b' }}>Ministry of Electricity</div>
            </div>
          </div>

          {/* Card */}
          <div
            className="rounded-xl p-8"
            style={{ background: '#172033', border: '1px solid rgba(51,65,85,0.5)' }}
          >
            <div className="mb-7">
              <h2 className="text-xl font-bold" style={{ color: '#f8fafc' }}>Sign In</h2>
              <p className="text-xs mt-1" style={{ color: '#64748b' }}>Authorized personnel only</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: '#94a3b8' }}>
                  Username or Email
                </label>
                <input
                  type="text"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  placeholder="operator@moe.gov.iq"
                  required
                  style={{
                    background: 'rgba(15,27,47,0.8)',
                    border: '1px solid rgba(51,65,85,0.7)',
                    color: '#e2e8f0',
                    outline: 'none',
                  }}
                  className="w-full px-3 py-2.5 rounded-lg text-sm transition-all
                    focus:ring-1 placeholder:text-slate-600"
                  onFocus={e => { e.currentTarget.style.borderColor = 'rgba(37,99,235,0.6)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'rgba(51,65,85,0.7)'; e.currentTarget.style.boxShadow = 'none'; }}
                />
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium" style={{ color: '#94a3b8' }}>Password</label>
                  <button type="button" className="text-[10px] transition-colors"
                    style={{ color: '#60a5fa' }}
                    onMouseEnter={e => { e.currentTarget.style.color = '#93c5fd'; }}
                    onMouseLeave={e => { e.currentTarget.style.color = '#60a5fa'; }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="••••••••••••"
                    required
                    style={{
                      background: 'rgba(15,27,47,0.8)',
                      border: '1px solid rgba(51,65,85,0.7)',
                      color: '#e2e8f0',
                      outline: 'none',
                    }}
                    className="w-full px-3 py-2.5 pr-10 rounded-lg text-sm transition-all placeholder:text-slate-600"
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(37,99,235,0.6)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(37,99,235,0.1)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(51,65,85,0.7)'; e.currentTarget.style.boxShadow = 'none'; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                    style={{ color: '#475569' }}
                  >
                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="remember"
                  checked={form.remember}
                  onChange={e => setForm(f => ({ ...f, remember: e.target.checked }))}
                  className="w-3.5 h-3.5 accent-blue-600 rounded"
                />
                <label htmlFor="remember" className="text-xs cursor-pointer" style={{ color: '#64748b' }}>
                  Keep me signed in for 8 hours
                </label>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm text-white transition-all disabled:opacity-70 mt-1"
                style={{ background: '#2563EB' }}
                onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#1d4ed8'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#2563EB'; }}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Authenticating…
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    Sign In to MDMS
                  </>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 pt-5" style={{ borderTop: '1px solid rgba(51,65,85,0.5)' }}>
              <div className="flex items-start gap-2 text-[10px]" style={{ color: '#334155' }}>
                <Shield size={11} className="shrink-0 mt-0.5" />
                <span>
                  Access is restricted to authorized Ministry of Electricity personnel. All sessions are logged and monitored in compliance with national security policy.
                </span>
              </div>
            </div>
          </div>

          {/* Env / version */}
          <div className="mt-4 flex items-center justify-between text-[10px]" style={{ color: '#334155' }}>
            <div className="flex items-center gap-1.5">
              <span
                className="px-1.5 py-0.5 rounded font-semibold tracking-wider text-[10px]"
                style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b' }}
              >
                UAT
              </span>
              <span>Environment</span>
            </div>
            <span>MDMS v2.4.1 · Build 2026-05</span>
          </div>
        </div>
      </div>
    </div>
  );
}
