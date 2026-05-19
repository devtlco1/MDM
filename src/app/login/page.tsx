'use client';
import { useState } from 'react';
import { Eye, EyeOff, Lock, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';

function HexLogoMark({ size = 52 }: { size?: number }) {
  const hex = (r: number) => {
    const s = (r * 0.866).toFixed(2);
    const h = (r * 0.5).toFixed(2);
    return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <rect width="52" height="52" rx="12" fill="#1e3a6e" />
      <g transform="translate(26,26)">
        {[19, 15, 11, 7, 3.5].map((r, i) => (
          <polygon
            key={r}
            points={hex(r)}
            stroke="white"
            strokeWidth="1.3"
            fill="none"
            opacity={parseFloat((0.95 - i * 0.12).toFixed(2))}
          />
        ))}
      </g>
    </svg>
  );
}

export default function LoginPage() {
  const [showPass, setShowPass]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [username, setUsername]   = useState('');
  const [password, setPassword]   = useState('');
  const [remember, setRemember]   = useState(false);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      localStorage.setItem('mdms-auth', '1');
      router.push('/');
    }, 1000);
  };

  return (
    <div className="mdms-login-page flex items-center justify-center p-6">
      <div className="w-full max-w-[380px]">

        {/* Logo + name */}
        <div className="flex flex-col items-center text-center mb-8">
          <HexLogoMark size={52} />
          <h1 className="text-lg font-bold mt-4 mdms-login-title tracking-tight">
            Iraq National MDMS
          </h1>
          <p className="text-xs mt-1 tracking-widest uppercase mdms-login-sub">
            Ministry of Electricity · Republic of Iraq
          </p>
        </div>

        {/* Card */}
        <div className="mdms-login-card p-7">
          <div className="mb-6">
            <h2 className="text-base font-semibold mdms-login-title">Sign In</h2>
            <p className="text-xs mt-0.5 mdms-login-sub">Authorized personnel only</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username */}
            <div>
              <label className="block mb-1.5 mdms-login-label">Username or Email</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder=""
                required
                autoComplete="username"
                className="mdms-login-input"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="mdms-login-label">Password</label>
                <button type="button" className="text-[10px] transition-colors" style={{ color: '#2563EB' }}>
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder=""
                  required
                  autoComplete="current-password"
                  className="mdms-login-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  style={{ color: 'var(--text-faint)' }}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="w-3.5 h-3.5 accent-blue-600 rounded"
              />
              <span className="text-xs mdms-login-sub">Keep me signed in for 8 hours</span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-semibold text-sm text-white transition-all disabled:opacity-60 mt-1"
              style={{ background: '#2563EB' }}
              onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#1D4ED8'; }}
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
                  Sign In
                </>
              )}
            </button>
          </form>

          {/* Security notice */}
          <div className="mt-6 pt-5 mdms-login-divider border-t">
            <div className="flex items-start gap-2">
              <Shield size={11} className="shrink-0 mt-0.5" style={{ color: 'var(--text-faint)' }} />
              <p className="text-[10px] mdms-login-footer-text leading-relaxed">
                Access restricted to authorized Ministry of Electricity personnel. All sessions are logged and monitored.
              </p>
            </div>
          </div>
        </div>

        {/* Version / env */}
        <div className="mt-4 flex items-center justify-between text-[10px] px-1 mdms-login-footer-text">
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded font-semibold tracking-wider text-[10px] mdms-uat-badge">UAT</span>
            <span>Environment</span>
          </div>
          <span>MDMS v2.4.1 · Build 2026-05</span>
        </div>
      </div>
    </div>
  );
}
