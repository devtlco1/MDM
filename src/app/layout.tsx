import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { AppChrome } from '@/components/layout/app-chrome';
import { ToastProvider } from '@/components/ui/toast';
import { ThemeProvider } from '@/components/ui/theme-provider';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — Meter Data Management System`,
    template: `%s · ${BRAND.name}`,
  },
  description: 'National Meter Data Management System — Ministry of Electricity, Republic of Iraq',
  applicationName: BRAND.name,
  icons: {
    icon: [
      { url: '/mdms-icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-icon.svg', type: 'image/svg+xml', sizes: '180x180' },
    ],
    shortcut: '/mdms-icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="h-full text-slate-200">
        <Script id="mdms-theme-init" strategy="beforeInteractive">
          {`(function(){var t=localStorage.getItem('mdms-theme')||'dark';document.documentElement.setAttribute('data-theme',t);})();`}
        </Script>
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
