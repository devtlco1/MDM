import type { Metadata } from 'next';
import './globals.css';
import { AppChrome } from '@/components/layout/app-chrome';
import { ToastProvider } from '@/components/ui/toast';
import { ThemeProvider } from '@/components/ui/theme-provider';

export const metadata: Metadata = {
  title: 'Iraq National MDMS — Meter Data Management System',
  description: 'National Meter Data Management System — Ministry of Electricity, Republic of Iraq',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `(function(){var t=localStorage.getItem('mdms-theme')||'dark';document.documentElement.setAttribute('data-theme',t);})();`
        }} />
      </head>
      <body className="h-full text-slate-200">
        <ThemeProvider>
          <ToastProvider>
            <AppChrome>
              {children}
            </AppChrome>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
