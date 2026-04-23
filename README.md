# MoolaCore — Agent Network Dashboard

A full-featured fintech operations dashboard for managing DDIN's agent network across Rwanda. Built with React + TypeScript + Vite + Tailwind CSS.

---

## Roles & Access

| Role | Business Title | Access |
|---|---|---|
| `super_admin` | Super Admin | Full system control — all pages, all data |
| `finance` | Finance | Float management, transactions, reconciliation |
| `agent_network_manager` | Network Management | Agent lifecycle, performance, recruitment |
| `territory_coordinator` | Territory Coordinator | Territory agents, sectors, float, reports |
| `sector_champion` | Sector Champion | Sector agents, float, analytics |
| `agent` | Agent | Own workspace, float, transactions, earnings |

---

## Demo Login Credentials

| Role | Username | Password |
|---|---|---|
| Super Admin | `superadmin` | `admin123` |
| Finance | `finance` | `finance123` |
| Network Management | `anm` | `anm123` |
| Territory Coordinator | `tc_kigali` | `tc123` |
| Sector Champion | `sc_gasabo` | `sc123` |
| Agent | `agent001` | `agent123` |

> All data is demo data stored in localStorage. No backend required.

---

## Features

### Super Admin
- **Dashboard** — Network KPIs, agent status, territory breakdown, top agents, recent transactions
- **All Users** — Agents + System Users tabs, role/sector/territory filters
- **KYC Approvals** — Review and approve agent identity documents
- **Network Management** — Territory Coordinators, agent lifecycle, recruitment
- **Fraud Alerts** — Flag suspicious transaction patterns
- **Audit Log** — Full system activity trail
- **Float Management** — Trust account top-up, distribution across the network
- **Transactions** — System-wide ledger: all roles, all types, From → To, filters (role, type, status, territory, date, amount), PDF + Excel export
- **Reports** — Network-wide analytics, agent performance rankings
- **Loan Management** — Float loan approvals and tracking

### Finance
- **Finance Dashboard** — Float overview, transaction monitoring, reconciliation tabs
- **Float Management** — Distribute float to Territory Coordinators and Sector Champions
- **Transactions** — Same full ledger as Admin — filter by Actor Role (Agent / Sector Champion / Territory Coordinator / Finance)
- **Reconciliation** — Balance checks and discrepancy reports
- **Inconsistencies** — Flag and resolve issues

### Network Management
- **Dashboard** — Network command center
- **Coordinators** — Territory Coordinator management
- **All Agents** — Full agent list across all territories
- **Recruit Agent** — Onboard new agents
- **Performance** — Network-wide performance tracking

### Territory Coordinator
- **Dashboard** — Territory snapshot
- **Sector Champions** — Manage champions in the territory
- **Agents** — All agents in territory
- **Float Management** — Distribute float within territory
- **Reports** — Territory-scoped analytics

### Sector Champion
- **Sector Overview** — Sector KPIs
- **Agents** — Agents in sector
- **Float Management** — Float for sector agents
- **Analytics** — Sector performance tracking
- **Reports** — Sector-scoped reports

### Agent
- **Business Overview** — Float balance, transaction summary, earnings snapshot
- **Buy Float** — Purchase float via MoMo/Bank
- **Transactions** — Own transaction history with filters and export
- **Performance** — Personal analytics
- **Borrow Float** — Float loan requests
- **Earnings** — Commission and fee summary

---

## Transaction Types

| Type | Description | Actor |
|---|---|---|
| `cash_in` | Customer deposits cash | Agent |
| `cash_out` | Customer withdraws cash | Agent |
| `float_purchase` | Agent/SC buys float | Agent / Sector Champion |
| `float_loan` | Finance issues float credit | Finance |
| `float_distribution` | Float pushed down the hierarchy | Finance / Territory Coordinator / Sector Champion |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Styling | Tailwind CSS |
| State | React Context + useReducer (localStorage persisted) |
| Routing | React Router v6 (lazy-loaded routes) |
| Charts | ApexCharts, ECharts, Chart.js |
| PDF Export | jsPDF + jspdf-autotable |
| Excel Export | xlsx (SheetJS) |
| Auth | localStorage-based (no backend) |

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

The app runs at `http://localhost:5173` by default.

---

## Data & State

All data lives in `localStorage` under the key `demoStore_v2`. The store auto-seeds on first load with:
- 3 territories, 9 sectors, 27 agents
- ~134 transactions across all roles and types

**To reset demo data:** Open browser DevTools → Application → Local Storage → delete the `demoStore_v2` key → refresh.

---

## Repository

[https://github.com/Kagabo183/didn-core-moola](https://github.com/Kagabo183/didn-core-moola)
