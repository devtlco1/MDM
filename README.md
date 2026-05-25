# Iraq National MDMS

**National Meter Data Management System** — Ministry of Electricity, Republic of Iraq

| | |
|---|---|
| **Version** | 2.5.0 |
| **Stack** | Next.js 16 · React 19 · TypeScript · Tailwind CSS |
| **Repository** | [github.com/devtlco1/MDM](https://github.com/devtlco1/MDM) |
| **Data model** | Frontend-only · in-memory simulation |

---

## Overview

High-fidelity **frontend demonstration** of the Iraq National MDMS — a national platform for smart meter reads, VEE (validation, estimation, editing), billing determinants, revenue protection, and operational oversight across distribution companies.

The UI behaves like a live operational system. All meter, campaign, billing, and audit data is **generated in the browser** from seeded TypeScript modules. There is **no backend, database, or external MDMS API**.

**HES integration:** Sunrise Smart Technology (DLMS/COSEM) — single vendor, national gateway model.

---

## Quick Start

### Prerequisites

- Node.js 20+
- npm 10+

### Local development

```bash
git clone https://github.com/devtlco1/MDM.git
cd MDM
npm install

# Mapbox token required for GIS map (Network Status Map)
cp .env.example .env.local
# Edit .env.local and set NEXT_PUBLIC_MAPBOX_TOKEN=your_token

npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — sign in with any credentials on the login screen (demo auth).

### Production build

```bash
npm run build
npm start
```

---

## Deploy (Vercel — recommended)

1. Import [devtlco1/MDM](https://github.com/devtlco1/MDM) on [vercel.com](https://vercel.com)
2. Framework preset: **Next.js** (auto-detected)
3. Add environment variable:
   - `NEXT_PUBLIC_MAPBOX_TOKEN` — your Mapbox public token
4. Deploy

Build command: `npm run build` · Output: Next.js default

---

## Demo Data Behaviour

| Behaviour | Detail |
|-----------|--------|
| **Refresh resets operational state** | Campaign launches, billing runs, table edits, and in-session changes are held in React state only — a full page reload restores original seeded data |
| **Stable timeline** | Demo “now” is anchored to `2026-05-25T17:00:00Z` for consistent SSR and repeatable demos |
| **Persisted in browser only** | Login session (`mdms-auth`) and theme preference (`mdms-theme`) via `localStorage` |
| **No real utility data** | All customers, meters, and amounts are simulated |

---

## National Deployment (Simulated Fleet)

| Metric | Value |
|--------|-------|
| Smart meters (rendered fleet) | **57** |
| Governorates | **5** (Baghdad, Najaf, Wasit, Nineveh, Maysan) |
| Distribution companies | **5** (subset of national structure) |
| Communication | GPRS / 4G modules per meter |
| Manufacturer | Sunrise Smart |
| Revenue exposure (national) | ~**4.5M IQD** (revenue protection cases) |
| Billing tariff (preview) | **120 IQD/kWh** |

### Governorates & companies

| Governorate | Distribution company | Meters |
|-------------|---------------------|--------|
| Baghdad | Baghdad DC | 12 |
| Najaf | Mid-Euphrates DC | 12 |
| Wasit (Kut) | Middle DC | 11 |
| Nineveh | North DC | 11 |
| Maysan (Amarah) | South DC | 11 |

*Kurdistan Region excluded (separate administration). National-scale figures in KPIs are scaled from this active pilot fleet.*

---

## Application Modules

| Route | Module |
|-------|--------|
| `/login` | Secure sign-in (demo) |
| `/` | Command Center — national KPIs, trends, company performance |
| `/grid` | National Grid Overview |
| `/meters` | Meter Operations — search, relay actions, work orders |
| `/campaigns` | Read Campaigns — launch wizard, progress, completion |
| `/vee` | VEE Workbench — exceptions, approval workflow |
| `/billing` | Billing Determinants — scope wizard, batches, CIS export, invoices |
| `/revenue` | Revenue Protection |
| `/energy` | Energy Balance (derived from meter consumption) |
| `/orders` | Remote Service Orders |
| `/events` | Events & Alarms |
| `/hes` | HES Gateway (Sunrise) |
| `/gis` | Network Status Map — Mapbox, animated MDMS↔HES↔meter links |
| `/reports` | Reports Center — HTML export with MDMS branding |
| `/integration` | Integration Hub |
| `/assets` | Asset Registry — meters, comm modules, feeders, transformers |
| `/workqueue` | Work Queue |
| `/audit` | Audit Trail |
| `/admin` | System Administration — users, roles, policies, parameters |
| `/profile` | Operator profile, settings, security |

---

## Key Features (Recent)

- **Billing engine** — live stats from meter pool; national / company / governorate / feeder / single-meter scope; HTML invoice export
- **Read campaigns** — full launch flow with HES progress and completion counts
- **GIS map** — residential clustering, animated network lines, MDMS & HES markers
- **Asset registry** — 57 meters + 57 comm modules + 5 feeders + 5 transformers
- **Reports** — unified HTML generators with hexagonal MDMS logo
- **Brand** — favicon, PWA manifest, header/sidebar/login identity mark
- **Hydration-safe dates** — fixed data anchor for server/client consistency
- **Dark / light theme** — persisted per browser

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| Next.js 16 (App Router) | Routing, SSR, metadata icons |
| TypeScript | Types & data contracts |
| Tailwind CSS 4 | Enterprise dark/light UI |
| Recharts | Operational charts |
| Mapbox GL | GIS network map |
| Lucide React | Icons |
| Framer Motion | UI motion |
| TanStack Table | Data tables (via shared `DataTable`) |

---

## Project Structure

```
src/
├── app/                      # Pages (App Router) + icon.svg, manifest.ts
├── components/
│   ├── layout/               # AppChrome, Header, Sidebar
│   └── ui/                   # KpiCard, DataTable, Modal, MapboxMap, MdmsBrandMark, …
├── data/
│   ├── anchor.ts             # Fixed demo timestamp (SSR-safe)
│   ├── timeline.ts           # Install date, billing cycles, history window
│   ├── meter-config.ts       # 57-meter deployment config
│   ├── meters.ts             # Smart meter pool generator
│   ├── companies.ts          # Distribution companies + national KPIs
│   └── index.ts              # Campaigns, VEE, billing batches, HES, audit, …
├── lib/
│   ├── billing-engine.ts     # Billing scope, batches, line items
│   ├── energy-balance.ts     # Energy totals from meter reads
│   ├── export.ts             # Client-side HTML/CSV exports
│   ├── report-generator.ts   # Report HTML templates
│   ├── brand.ts              # Logo SVG + brand constants
│   ├── map-coords.ts         # Governorate & cluster coordinates
│   └── utils.ts              # Formatting, dates, seeded random
└── types/
    └── index.ts              # Shared TypeScript interfaces
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_MAPBOX_TOKEN` | For `/gis` | Mapbox public access token |

Copy `.env.example` to `.env.local` for local use. **Never commit** `.env.local`.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Run production server |
| `npm run lint` | ESLint |

---

## Production Path (Not in This Repo)

A production MDMS would add:

- Real HES / AMI integration (DLMS/COSEM)
- Enterprise database and audit persistence
- VEE processing engine and billing export services
- IAM, MFA, and national-scale HA deployment

See [FINAL_REVIEW.md](./FINAL_REVIEW.md) for extended technical notes.

---

## License & Disclaimer

Demonstration software for the Ministry of Electricity, Republic of Iraq.  
**All data is simulated. No real customer, meter, or billing records are used.**
