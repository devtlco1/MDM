import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: 'MDMS',
    description: 'National Meter Data Management System — Ministry of Electricity, Republic of Iraq',
    start_url: '/',
    display: 'standalone',
    background_color: '#070D1A',
    theme_color: BRAND.primary,
    icons: [
      {
        src: '/mdms-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon.svg',
        sizes: '180x180',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
