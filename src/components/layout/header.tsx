'use client';
import { useState, useEffect } from 'react';
import { Bell, Search, ChevronDown, Sun, Moon, LogOut, User, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const router = useRouter();

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('mdms-auth');
    router.push('/login');
  };

  return (
    <header className="mdms-header fixed top-0 left-0 right-0 h-14 z-40 flex items-center px-4 gap-4">

      {/* Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <MdmsBrandMark />
        <div className="hidden sm:block leading-none">
          <div className="text-sm font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Iraq National MDMS
          </div>
          <div className="text-[10px] mt-0.5 tracking-widest uppercase" style={{ color: 'var(--text-muted)' }}>
            Ministry of Electricity · Republic of Iraq
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-sm hidden lg:flex items-center gap-2 px-3 py-1.5 ml-2 mdms-search">
        <Search size={13} className="shrink-0" style={{ color: 'var(--input-ph)' }} />
        <input
          type="text"
          placeholder="Search meters, campaigns, customers…"
          className="flex-1 text-xs focus:outline-none"
        />
        <kbd className="text-[10px] px-1.5 py-0.5 rounded mdms-search-kbd">⌘K</kbd>
      </div>

      <div className="ml-auto flex items-center gap-1.5">

        {/* Live clock */}
        <div className="hidden md:block text-xs tabular-nums mdms-clock px-1">{time}</div>

        {/* System health */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium mdms-health-badge">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: 'var(--success-text)' }} />
          <span className="hidden md:inline">System Healthy</span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggle}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg mdms-header-btn"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => { setNotifOpen(v => !v); setUserMenuOpen(false); }}
            className="relative p-2 rounded-lg mdms-header-btn"
          >
            <Bell size={15} />
            <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
              style={{ background: '#EF4444' }}>7</span>
          </button>
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-11 w-80 rounded-xl z-50 overflow-hidden mdms-dropdown">
                <div className="px-4 py-2.5 flex items-center justify-between mdms-dropdown-header">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Notifications</span>
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>7 unread</span>
                </div>
                {[
                  { text: 'Critical tamper event: IQ-MTR-2026-004827', time: '2m ago',  dot: '#EF4444' },
                  { text: 'Campaign RC-20260518-0040 at 74% completion', time: '8m ago', dot: '#3B82F6' },
                  { text: 'Fluentgrid UHES degraded — latency 892ms',   time: '15m ago',dot: '#FACC15' },
                  { text: 'VEE queue: 312 exceptions pending review',    time: '1h ago', dot: '#FACC15' },
                  { text: 'Billing export for Najaf completed',          time: '2h ago', dot: '#00D4A6' },
                ].map((n, i) => (
                  <div key={i} className="flex items-start gap-3 px-4 py-2.5 cursor-pointer mdms-dropdown-item">
                    <span className="w-2 h-2 rounded-full shrink-0 mt-0.5" style={{ background: n.dot }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs leading-snug mdms-dropdown-item-text">{n.text}</div>
                      <div className="text-[10px] mt-0.5 mdms-dropdown-item-sub">{n.time}</div>
                    </div>
                  </div>
                ))}
                <div className="px-4 py-2">
                  <button className="text-xs transition-colors" style={{ color: '#2563EB' }}>
                    View all notifications →
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => { setUserMenuOpen(v => !v); setNotifOpen(false); }}
            className="flex items-center gap-2 px-2.5 py-1.5 mdms-user-btn"
          >
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #2563EB, #1e40af)' }}>MO</div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-medium leading-tight mdms-user-text-primary">Ministry Operator</div>
              <div className="text-[10px] leading-tight mdms-user-text-secondary">MOE · Admin Role</div>
            </div>
            <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} />
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 top-11 w-56 rounded-xl z-50 overflow-hidden mdms-dropdown">
                <div className="px-4 py-3 mdms-dropdown-header">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ background: 'linear-gradient(135deg, #2563EB, #1e40af)' }}>MO</div>
                    <div>
                      <div className="text-xs font-semibold mdms-dropdown-item-text">Ministry Operator</div>
                      <div className="text-[10px] mdms-dropdown-item-sub">MOE · Admin Role</div>
                    </div>
                  </div>
                </div>
                <div className="p-1.5">
                  <button
                    onClick={() => { setUserMenuOpen(false); router.push('/profile'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors mdms-header-btn"
                  >
                    <User size={13} />
                    <span>View Profile</span>
                  </button>
                  <button
                    onClick={() => { setUserMenuOpen(false); router.push('/profile?tab=settings'); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors mdms-header-btn"
                  >
                    <Settings size={13} />
                    <span>Account Settings</span>
                  </button>
                  <div className="h-px mx-2 my-1" style={{ background: 'var(--border)' }} />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors text-red-400"
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <LogOut size={13} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
