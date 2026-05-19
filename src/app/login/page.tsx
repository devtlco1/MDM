'use client';
import { useState } from 'react';
import { Eye, EyeOff, Lock, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';

function HexLogoMark({ size = 72 }: { size?: number }) {
  const hex = (r: number) => {
    const s = (r * 0.866).toFixed(2);
    const h = (r * 0.5).toFixed(2);
    return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
  };
  const vb = size;
  const cx = size / 2;
  const radii = [cx * 0.73, cx * 0.58, cx * 0.42, cx * 0.27, cx * 0.135];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} fill="none" aria-hidden="true">
      <rect width={vb} height={vb} rx={vb * 0.23} fill="#1e3a6e" />
      <g transform={`translate(${cx},${cx})`}>
        {radii.map((r, i) => (
          <polygon
            key={r}
            points={hex(r)}
            stroke="white"
            strokeWidth="1.4"
            fill="none"
            opacity={parseFloat((0.95 - i * 0.12).toFixed(2))}
          />
        ))}
      </g>
    </svg>
  );
}

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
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
    <div className="min-h-screen flex">

      {/* ── Left panel — always dark branded ── */}
      <div
        className="hidden md:flex md:w-[55%] flex-col items-center justify-center relative overflow-hidden"
        style={{ background: '#070D1A' }}
      >
        {/* Subtle hex grid background */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.04]"
          style={{ pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <defs>
            <pattern id="hex-bg" x="0" y="0" width="60" height="69.3" patternUnits="userSpaceOnUse">
              <polygon points="30,0 60,17.3 60,52 30,69.3 0,52 0,17.3" fill="none" stroke="white" strokeWidth="1" />
              <polygon points="30,34.6 60,52 60,86.6 30,104 0,86.6 0,52" fill="none" stroke="white" strokeWidth="1" transform="translate(30,34.6)" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hex-bg)" />
        </svg>

        {/* Radial glow behind logo */}
        <div
          className="absolute"
          style={{
            width: '480px', height: '480px',
            background: 'radial-gradient(circle, rgba(37,99,235,0.12) 0%, transparent 70%)',
            top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)',
            pointerEvents: 'none',
          }}
        />

        <div className="relative z-10 flex flex-col items-center text-center px-12">
          <HexLogoMark size={88} />
          <h1
            className="mt-7 font-bold tracking-tight"
            style={{ color: '#FFFFFF', fontSize: '2.1rem', lineHeight: 1.15, letterSpacing: '-0.025em' }}
          >
            Iraq National MDMS
          </h1>
          <p
            className="mt-3 font-medium tracking-widest uppercase"
            style={{ color: 'rgba(148,163,184,0.75)', fontSize: '0.75rem', letterSpacing: '0.14em' }}
          >
            Ministry of Electricity · Republic of Iraq
          </p>

          {/* Thin divider */}
          <div className="mt-8 w-16 h-px" style={{ background: 'rgba(37,99,235,0.4)' }} />
        </div>

        {/* Bottom version label */}
        <div
          className="absolute bottom-6 text-center"
          style={{ color: 'rgba(71,85,105,0.7)', fontSize: '11px', letterSpacing: '0.04em' }}
        >
          MDMS v2.4.1 · Secure Government Network
        </div>
      </div>

      {/* ── Right panel — themed form ── */}
      <div className="flex-1 mdms-login-page flex items-center justify-center p-6">
        <div className="w-full max-w-[380px]">

          {/* Mobile logo (hidden on md+) */}
          <div className="flex flex-col items-center text-center mb-8 md:hidden">
            <HexLogoMark size={52} />
            <h1 className="text-lg font-bold mt-4 mdms-login-title tracking-tight">Iraq National MDMS</h1>
            <p className="text-xs mt-1 tracking-widest uppercase mdms-login-sub">
              Ministry of Electricity · Republic of Iraq
            </p>
          </div>

          {/* Form card */}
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

          {/* Footer */}
          <div className="mt-4 flex items-center justify-between text-[10px] px-1 mdms-login-footer-text">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded font-semibold tracking-wider text-[10px] mdms-uat-badge">UAT</span>
              <span>Environment</span>
            </div>
            <span>Build 2026-05</span>
          </div>
        </div>
      </div>
    </div>
  );
}
