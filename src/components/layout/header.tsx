'use client';
import { useState, useEffect } from 'react';
import { Bell, Search, ChevronDown, Shield, Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/ui/theme-provider';

function MdmsBrandMark() {
  const hex = (r: number) => {
    const s = (r * 0.866).toFixed(2);
    const h = (r * 0.5).toFixed(2);
    return `0,${-r} ${s},${-h} ${s},${h} 0,${r} ${-s},${h} ${-s},${-h}`;
  };
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-label="Iraq National MDMS">
      <rect width="30" height="30" rx="7" fill="#1e3a6e" />
      <g transform="translate(15,15)">
        {[11, 8.5, 6, 3.5, 1.5].map((r, i) => (
          <polygon
            key={r}
            points={hex(r)}
            stroke="white"
            strokeWidth="1.1"
            fill="none"
            opacity={parseFloat((0.95 - i * 0.12).toFixed(2))}
          />
        ))}
      </g>
    </svg>
  );
}

export function Header() {
  const [time, setTime] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const { theme, toggle } = useTheme();

  useEffect(() => {
    const tick = () => {
      setTime(new Date().toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 h-14 z-40 flex items-center px-4 gap-4"
      style={{ background: '#0F1B2F', borderBottom: '1px solid rgba(30,58,110,0.6)' }}>

      {/* Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <MdmsBrandMark />
        <div className="hidden sm:block leading-none">
          <div className="text-sm font-semibold text-white tracking-tight">Iraq National MDMS</div>
          <div className="text-[10px] text-slate-500 mt-0.5 tracking-widest uppercase">Ministry of Electricity · Republic of Iraq</div>
        </div>
        <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.18)', color: '#f59e0b' }}>
          <Shield size={9} />
          UAT
        </div>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-sm hidden lg:flex items-center gap-2 rounded-lg px-3 py-1.5 ml-2"
        style={{ background: 'rgba(15,27,47,0.8)', border: '1px solid rgba(37,99,235,0.12)' }}>
        <Search size={13} className="text-slate-500 shrink-0" />
        <input
          type="text"
          placeholder="Search meters, campaigns, customers…"
          className="flex-1 bg-transparent text-xs text-slate-300 placeholder-slate-600 focus:outline-none"
        />
        <kbd className="text-[10px] text-slate-600 px-1.5 py-0.5 rounded font-mono"
          style={{ background: 'rgba(15,27,47,0.9)' }}>⌘K</kbd>
      </div>

      <div className="ml-auto flex items-center gap-2">

        {/* Live clock */}
        <div className="hidden md:block text-xs text-slate-500 font-mono tabular-nums">{time}</div>

        {/* System health */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
          style={{ background: 'rgba(0,212,166,0.08)', border: '1px solid rgba(0,212,166,0.2)', color: '#00D4A6' }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#00D4A6' }} />
          <span className="hidden md:inline">System Healthy</span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggle}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
          style={{ ':hover': { background: 'rgba(37,99,235,0.1)' } } as React.CSSProperties}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.1)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(v => !v)}
            className="relative p-2 text-slate-400 hover:text-slate-200 rounded-lg transition-colors"
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
          >
            <Bell size={15} />
            <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
              style={{ background: '#EF4444' }}>7</span>
          </button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-10 w-80 rounded-xl shadow-2xl z-50 overflow-hidden"
                style={{ background: '#0F1B2F', border: '1px solid rgba(30,58,110,0.5)' }}>
                <div className="px-4 py-2.5 flex items-center justify-between"
                  style={{ borderBottom: '1px solid rgba(30,58,110,0.5)' }}>
                  <span className="text-xs font-semibold text-slate-200">Notifications</span>
                  <span className="text-[10px] text-slate-500">7 unread</span>
                </div>
                {[
                  { text: 'Critical tamper event: IQ-MTR-2026-004827', time: '2m ago',  dot: '#EF4444' },
                  { text: 'Campaign RC-20260518-0040 at 74% completion', time: '8m ago', dot: '#3B82F6' },
                  { text: 'Fluentgrid UHES degraded — latency 892ms',   time: '15m ago',dot: '#FACC15' },
                  { text: 'VEE queue: 312 exceptions pending review',    time: '1h ago', dot: '#FACC15' },
                  { text: 'Billing export for Najaf completed',          time: '2h ago', dot: '#00D4A6' },
                ].map((n, i) => (
                  <div key={i}
                    className="flex items-start gap-3 px-4 py-2.5 cursor-pointer transition-colors"
                    style={{ borderBottom: '1px solid rgba(30,58,110,0.3)' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.06)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <span className="w-2 h-2 rounded-full shrink-0 mt-0.5" style={{ background: n.dot }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs text-slate-300 leading-snug">{n.text}</div>
                      <div className="text-[10px] text-slate-600 mt-0.5">{n.time}</div>
                    </div>
                  </div>
                ))}
                <div className="px-4 py-2">
                  <button className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
                    View all notifications →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* User */}
        <button
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-colors"
          style={{ border: '1px solid transparent' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(37,99,235,0.08)'; e.currentTarget.style.borderColor = 'rgba(37,99,235,0.18)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
        >
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ background: 'linear-gradient(135deg, #2563EB, #1e40af)' }}>MO</div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-medium text-slate-200 leading-tight">Ministry Operator</div>
            <div className="text-[10px] text-slate-500 leading-tight">MOE · Admin Role</div>
          </div>
          <ChevronDown size={12} className="text-slate-500" />
        </button>
      </div>
    </header>
  );
}

// suppress unused import warning
const _cn = cn;
