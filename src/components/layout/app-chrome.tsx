'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Header } from './header';
import { Sidebar } from './sidebar';

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname !== '/login' && !localStorage.getItem('mdms-auth')) {
      router.push('/login');
    }
  }, [pathname, router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (pathname === '/login') return <>{children}</>;

  return (
    <>
      <Header onMenuToggle={() => setSidebarOpen(v => !v)} />
      <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <main className="mt-14 min-h-[calc(100vh-3.5rem)] p-4 sm:p-6 lg:ml-60 mdms-app-bg">
        {children}
      </main>
    </>
  );
}
