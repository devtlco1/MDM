'use client';
import { usePathname } from 'next/navigation';
import { Header } from './header';
import { Sidebar } from './sidebar';

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/login') return <>{children}</>;
  return (
    <>
      <Header />
      <Sidebar />
      <main className="ml-60 mt-14 min-h-[calc(100vh-3.5rem)] p-6 mdms-app-bg">
        {children}
      </main>
    </>
  );
}
