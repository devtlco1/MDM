# Iraq National MDMS
## National Meter Data Management System — Ministry of Electricity, Republic of Iraq

**Environment:** UAT  
**Version:** 2.4.1  
**Date:** May 2026

---

## Project Overview

This is a high-fidelity frontend UAT demonstration for the **Iraq National Meter Data Management System (MDMS)** — a national platform for smart meter data collection, validation, billing preparation, and revenue protection across all federal distribution companies in Iraq.

The system represents a realistic pre-production UAT environment designed to demonstrate full MDMS operational capabilities to a Ministry technical review committee.

**This is a frontend-only simulation.** All data is generated in-memory. No real meters, no real customers, no real backend. The UI behaves like a real operational system.

---

## How to Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open in browser
http://localhost:3000
```

For a production build:
```bash
npm run build
npm start
```

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| Next.js 16 (App Router) | Frontend framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling (dark enterprise theme) |
| Recharts | Operational charts and graphs |
| Lucide React | Icon system |
| Framer Motion | Operational animations |
| clsx + tailwind-merge | Class utilities |

**No backend. No database. No external APIs.**

---

## Module List

| # | Route | Module Name |
|---|-------|-------------|
| 1 | `/` | Command Center |
| 2 | `/grid` | National Grid Overview |
| 3 | `/meters` | Meter Operations |
| 4 | `/campaigns` | Read Campaigns |
| 5 | `/vee` | VEE Workbench |
| 6 | `/billing` | Billing Determinants |
| 7 | `/revenue` | Revenue Protection |
| 8 | `/energy` | Energy Balance |
| 9 | `/orders` | Remote Service Orders |
| 10 | `/events` | Events & Alarms |
| 11 | `/hes` | HES Gateway |
| 12 | `/gis` | GIS Network Map |
| 13 | `/reports` | Reports Center |
| 14 | `/integration` | Integration Hub |
| 15 | `/assets` | Asset Registry |
| 16 | `/workqueue` | Work Queue |
| 17 | `/audit` | Audit Trail |
| 18 | `/admin` | System Administration |

---

## Distribution Companies Covered

| Company | Governorates | Smart Meters |
|---------|-------------|--------------|
| Baghdad Distribution Company | Baghdad | 24,815 |
| Middle Distribution Company | Diyala, Wasit, Anbar | 17,932 |
| Middle Euphrates Distribution Company | Najaf, Karbala, Babil, Diwaniyah | 19,406 |
| South Distribution Company | Basra, Maysan, Dhi Qar, Muthanna | 18,604 |
| North Distribution Company | Nineveh, Kirkuk, Salah Al-Din | 17,930 |
| **National Total** | **14 Governorates** | **98,687** |

*Kurdistan Region excluded (separate administration)*

---

## National KPIs (Simulated)

| KPI | Value |
|-----|-------|
| Total Smart Meters | 98,687 |
| Online Meters | 93,842 (95.1%) |
| Read Success Rate | 96.4% |
| Billing-Ready Reads | 82,430 |
| Open Tamper Cases | 376 |
| National Loss Index | 21.7% |
| Monthly Energy Delivered | 148.7 GWh |
| Revenue Exposure | IQD 4.82B |

---

## UAT Data Explanation

The system uses a **procedural data generation engine** to simulate the 98,687 national meter fleet:

- **500 meters** are fully rendered in Meter Operations with realistic data
- **KPI totals** reflect the full 98,687 fleet
- All meter numbers follow the format: `IQ-MTR-2026-XXXXXX`
- Customer accounts follow: `IQ-AC-XXXXXXXX`
- Feeder codes: `BG-KR-11-047` (company-region-voltage-feeder number)
- All Iraqi governorate, branch, sector, and transformer names are realistic transliterations

Data is seeded deterministically — the same data appears on every page load, which is important for consistent committee demonstrations.

---

## No-Backend Explanation

This demo intentionally has no backend because:

1. It is a UAT environment for committee review, not a production system
2. All operational workflows are simulated in-browser
3. No real customer, meter, or billing data is involved
4. This keeps deployment simple: just `npm run dev`

In production, the backend would include: HES integration servers, Oracle/PostgreSQL database, VEE processing engine, billing export services, and full API layer.

---

## Future Implementation Path

See [FINAL_REVIEW.md](./FINAL_REVIEW.md) for the complete technical roadmap to production implementation, including:
- Real HES integration (DLMS/COSEM, ANSI C12.22)
- Database architecture
- Security hardening
- National-scale performance targets
- Compliance and data retention requirements

---

## Project Files

```
src/
├── app/                    # Next.js App Router pages (18 routes)
├── components/
│   ├── layout/             # Header, Sidebar
│   └── ui/                 # Badge, Button, DataTable, KpiCard, Modal, PageHeader, Select, Toast
├── data/                   # Simulated data layer
│   ├── companies.ts        # Distribution companies + national KPIs
│   ├── meters.ts           # Meter fleet generator
│   └── index.ts            # All other data (campaigns, VEE, billing, etc.)
├── lib/
│   └── utils.ts            # Formatting, random, Iraqi names, dates
└── types/
    └── index.ts            # All TypeScript interfaces
PROJECT_NOTES.md            # Development notes and phase tracking
FINAL_REVIEW.md             # Complete review and committee presentation guide
README.md                   # This file
```

---

*Iraq National MDMS UAT Demo — Ministry of Electricity, Republic of Iraq*  
*All data is simulated. No real utility data has been used.*
