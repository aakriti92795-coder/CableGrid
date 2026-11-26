# CableGuard

**Global Submarine Cable Emergency Response & Repair Resource Coordination Platform**
SAP-enabled decision support for multi-incident subsea cable resilience, vessel allocation and readiness governance.

Built from the *CableGuard BRD v1.0 (Competition-Ready Baseline, Nov 2026)* on the **SAP Cloud Application Programming Model (CAP)**:
the same CDS data model runs on **SQLite on your laptop** and on **SAP HANA Cloud** in production.

> ⚠️ All cable names, coordinates, vessels, depot quantities and timelines are **synthetic demonstration data** (BRD §12).

---

## 1. What's inside

| BRD module | Where in the app | What it does |
|---|---|---|
| **MOD-A** Incident Command Dashboard | *Incident Command* | Severity board, map, KPIs, filters (severity / region / blocker), alerts, role-specific next actions |
| **MOD-B** Global Repair Resource Exchange | *Resource Exchange* | 4-stage matching (technical → availability → port logistics → composite score), top-3 bundles, disqualified list, full score explanation |
| **MOD-C** Multi-Incident Crisis Simulator | *Crisis Simulator* | Contention detection, scenarios A Priority-First / B First-Reported / C Permit-Ready / D Optimised, restoration curves, permit break-even analysis |
| **MOD-D** Permit & Readiness Tracker | *Permit & Readiness* | 5 mobilisation gates per incident, permit SLAs, escalations; departure/arrival are hard-gated |
| **MOD-E** Decision & Allocation System | *Decision & Allocation* | Approve / Reject with mandatory rationale, segregation of duties, resource reservation |
| NFR-03 audit | *Governance Audit Log* | Insert-only, SHA-256 hash-chained log with one-click integrity verification and CSV export |

All **7 stakeholder roles** sign in from the start page (mock users, password `cableguard`).
The full 10-step workflow (Reported → … → Closed & archived) is implemented end-to-end.

---

## 2. Run it on localhost (Windows)

### Prerequisites
* **Node.js 22 LTS (22.12 or newer)** or Node 24 – download from <https://nodejs.org>. Check with `node -v`.
  (CAP 10 uses Node's built-in SQLite driver, so **no native build tools, no database install** are needed.)
* A modern browser (Chrome / Edge / Firefox).

### Steps
Open **PowerShell** or **Command Prompt**:

```bat
:: 1) unzip, then go into the project folder
cd C:\Projects\cableguard

:: 2) install dependencies (~80 small packages, < 1 minute)
npm.cmd install

:: 3) create the local database with the synthetic demo data
npm.cmd run setup

:: 4) start the server
npm.cmd start
```

Open **<http://localhost:4004>** and pick a role card.
(Step 3 is optional – `npm.cmd start` creates the database automatically on first run.)

You will see `ExperimentalWarning: SQLite is an experimental feature` in the console – this is harmless (Node's built-in SQLite).

### Everyday commands

| Task | Command |
|---|---|
| Start the app | `npm.cmd start` |
| Stop the app | `Ctrl + C` in the server window |
| Reset to clean demo data | stop the server, then `npm.cmd run reset`, then `npm.cmd start` |
| Run the engine unit tests | `npm.cmd test` |
| Run the BRD §12 walkthrough automatically against the API | reset, start the server, then in a **second** window: `npm.cmd run demo` (add `-- --full` to continue through execution & closure) |
| Use another port | PowerShell: `$env:PORT=4005; npm.cmd start` · cmd: `set PORT=4005` then `npm.cmd start` |

### Sign-in users (development only)

| Role | User | Organisation |
|---|---|---|
| 1 Incident Coordinator | `coordinator` | Indian Ocean & Red Sea RMA |
| 2 Cable Owner / Telecom Operator | `owner` / `owner2` | Red Sea Trunk Consortium / Gulf Digital Carriers |
| 3 Repair Vessel Operator | `vessel` / `vessel2` | Oceanic Cable Ships Ltd / Arabian Marine Services |
| 4 Equipment & Inventory Manager | `inventory` | Indian Ocean Cable Depot Co. |
| 5 Port & Shipyard Coordinator | `port` | Djibouti Marine Base |
| 6 Government / Permit Coordinator | `permit` | Maritime Permits Desk |
| 7 Decision Approver | `approver` | Consortium Crisis Directorate |

Password for all: `cableguard`. Use **Switch role** (top right) to change user.

---

## 3. Five-minute demo (BRD §12)

Full click-by-click script with expected outputs: **[docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)**. In short:

1. **Dual fault intake** – `owner` → *Report Cable Fault* → **Prefill demo INC-01** → Submit. `owner2` does the same with **INC-02**.
   `coordinator` opens each incident → **Validate incident** (repair needs derived: *DP2 deep-water vessel, Joint-X*).
2. **Resource Exchange & gate check** – `coordinator` → *Resource Exchange* → **Run** for INC-01 and INC-02.
   CS Pacific Guardian is top fit for both (~37 h away), INC-01 flagged *Pending Coastal EEZ Permit (48h)*; CS Coastal Pioneer disqualified (depth & joint mismatch).
3. **Crisis simulation** – *Crisis Simulator* → **Run**. Contention on CS Pacific Guardian, crew and the Djibouti spare lot is detected;
   Scenario A (Priority-First) is recommended – INC-01 restored ~Day 5 instead of Day 8 under First-Reported.
4. **Approval & audit** – `approver` → *Decision & Allocation* → rationale *"Prioritize Tier-1 trunk; fast-track EEZ permit"* → **Approve**.
   Status becomes *Approved – Mobilising*; the hash-chained audit entry appears in *Governance Audit Log* (**Verify chain integrity**).

---

## 4. Project structure

```
cableguard/
├─ db/
│  ├─ schema.cds              CDS data model (HANA Cloud / SQLite) – incidents, vessels, spares, ports, permits, gates, simulations, decisions, audit
│  └─ seed.js                 synthetic demo dataset (times generated relative to "now")
├─ srv/
│  ├─ cableguard-service.cds  OData V4 service at /api – read models + role-restricted actions
│  ├─ cableguard-service.js   workflow, RBAC, readiness gating, approvals, hash-chained audit
│  └─ lib/engine.js           pure decision engine: needs, 4-stage matching, scoring, crisis simulation
├─ app/                       Fiori-Horizon-style single-page UI (vanilla JS, no CDN – works offline / low bandwidth)
├─ scripts/
│  ├─ setup-db.js             create / reset local database
│  └─ demo-walkthrough.js     automated BRD §12 walkthrough against the API
├─ test/engine.test.js        unit tests (node:test)
├─ docs/                      ARCHITECTURE.md (traceability & SAP mapping), DEMO_SCRIPT.md
├─ mta.yaml, xs-security.json SAP BTP deployment templates (HANA Cloud + XSUAA) – target scope
└─ server.js                  bootstrap: gzip (NFR-04), first-run DB setup, DB-level audit immutability
```

API: <http://localhost:4004/api/$metadata> (OData V4). Health: <http://localhost:4004/health>.

---

## 5. Troubleshooting

| Symptom | Fix |
|---|---|
| `The engine "node" is incompatible` / `node:sqlite` not found | Install Node **22.12+** (or 24) and run `npm.cmd install` again |
| `EADDRINUSE :4004` | Another server is running – close it or use another port (see table above) |
| `Cannot reset … EBUSY` | Stop the running server (`Ctrl + C`) before `npm.cmd run reset` |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Use `npm.cmd …` exactly as shown (bypasses the PowerShell execution policy) |
| Browser shows a username/password popup | Close it and sign in through the role cards on <http://localhost:4004> |
| Want a clean demo again | `Ctrl + C`, `npm.cmd run reset`, `npm.cmd start` |

---

## 6. Prototype vs. enterprise scope (BRD §09)

| Component | This prototype | Target |
|---|---|---|
| SAP HANA Cloud | CDS model identical; runs on SQLite locally | `[production]` profile → HANA Cloud via `@cap-js/hana` + `mta.yaml` |
| Application logic | ✅ Fully implemented (matching, gating, simulation, approvals) | Same code on SAP BTP Cloud Foundry |
| Role-based Fiori-style UI | ✅ 7 role workflows | SAP Fiori elements / UI5 apps on Work Zone |
| SAP Analytics Cloud | Embedded KPI tiles & charts | SAC live connection to HANA Cloud |
| SAP Integration Suite | Manual / structured data entry | AIS feeds, NOC alarms, customs & port portals |

CableGuard is **decision support**: it ranks and simulates; an authorised human always approves the allocation.
