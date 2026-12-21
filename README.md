# CivicConnect — Civic Issue Tracker & Small Business Management Platform

**CivicConnect** is a full-stack, data-driven web platform connecting citizens, municipal administrators, and small-scale business owners through a centralized relational database, secure RESTful API, geolocation mapping, and live administrative analytics.

---

## Key Capabilities

- **Citizen Portal**: Register, log in, submit municipal issues with photo attachments and interactive GPS/map pin selection, detect nearby duplicate reports, track status workflow (`Submitted → Under Review → Assigned → In Progress → Resolved → Closed`, plus `Rejected` with reason), view audit timelines, submit post-resolution star-rating feedback, and explore the local business directory.
- **Municipal Admin Command Center**: Live KPI metrics (`Total`, `Pending`, `In Progress`, `Resolved`, `Resolution Rate`, `SLA Compliance Rate`) computed directly from database records, interactive Recharts visualizations (Category Donut, Monthly Trends Line, Department Bar, Priority & SLA Breakdowns), Leaflet geospatial issue map, department assignment, SLA deadline management, user & business moderation, department CRUD, and downloadable filtered CSV reports.
- **Small Business Management Hub**: Register and update business profiles with cover images and map locations, manage products/services (add, edit, delete, pricing, availability), and monitor citizen profile engagement views.
- **Public Business Directory**: Search registered businesses by keyword, category, and location with both card grid and interactive map views.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS, React Router v6, Recharts, Leaflet (OpenStreetMap), Lucide React, Axios |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Zod, Helmet, CORS, Express Rate Limit |
| **Database** | Normalized 10-table relational schema supporting **PostgreSQL** (`pg`) for production and zero-setup embedded **SQLite** (`node:sqlite` built into Node.js) for instant local development |

---

## Database Schema

All 10 normalized relational tables with primary keys, foreign key constraints, `CHECK` constraints, and performance indexes are defined in:
- `database/schema.sql` (PostgreSQL)
- `database/migrations/001_initial_schema.sql` (PostgreSQL migration)
- `database/migrations/001_initial_schema.sqlite.sql` (SQLite migration)
- `database/seeds/001_reference_data.sql` (PostgreSQL reference seed)

Tables: `users`, `categories`, `departments`, `complaints`, `complaint_images`, `complaint_assignments`, `complaint_status_history`, `businesses`, `products`, `feedback`.

---

## Local Development Demo Accounts

The database seeder provisions **20 citizens**, **3 administrators**, **10 small business owners/businesses**, **31 products/services**, and **60 realistic complaints** spread over ~6 months.

| Role | Email | Password |
| --- | --- | --- |
| **Citizen** | `citizen@civicconnect.gov` | `Citizen@123` |
| **Administrator** | `admin@civicconnect.gov` | `Admin@123` |
| **Business Owner** | `owner@civicconnect.gov` | `Business@123` |

> These credentials are strictly for local development and demonstration. Change all secrets and remove/rotate demo accounts before any production deployment.

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js **v22.5+** (tested on v26.14.0, includes built-in `node:sqlite`)
- Optional: PostgreSQL 14+ (set `DB_CLIENT=postgres` in `backend/.env` when using PostgreSQL)

### 2. Configure Environment
Copy `.env.example` to `backend/.env` and update secrets as needed:
```bash
cp .env.example backend/.env
```
By default `DB_CLIENT=sqlite` is pre-configured for zero-setup local persistence at `backend/data/civicconnect.sqlite`.

To switch to **PostgreSQL**:
```env
DB_CLIENT=postgres
DATABASE_URL=postgresql://postgres:password@localhost:5432/civicconnect
```

### 3. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Migrate & Seed Database
```bash
cd backend
npm run migrate
npm run seed -- --force
```
*(The server also automatically runs migrations and seeds initial demo data if the database is empty.)*

### 5. Run Backend & Frontend
Terminal 1 (Backend API — `http://localhost:5000`):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend UI — `http://localhost:5173`):
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser!

---

## Project Structure

```text
civic-connect/
├── frontend/
│   ├── src/
│   │   ├── components/   # UI kit, Leaflet maps, status workflow timeline
│   │   ├── context/      # AuthContext (JWT/RBAC), ToastContext
│   │   ├── layouts/      # PublicLayout, role-aware DashboardLayout
│   │   ├── pages/        # 19 pages grouped by auth, public, citizen, business, admin
│   │   └── services/     # Axios API client & typed helpers
│   └── package.json
├── backend/
│   ├── config/           # env, db adapter (sqlite/postgres), multer upload config
│   ├── controllers/      # auth, complaint, admin, business, meta
│   ├── middleware/       # JWT auth, RBAC authorize, Zod validator, errorHandler
│   ├── routes/           # RESTful Express routers
│   ├── scripts/          # migrate.js, seed.js
│   ├── services/         # complaint, analytics, business, seed business logic
│   ├── validators/       # Zod validation schemas
│   └── server.js
├── database/
│   ├── migrations/       # PostgreSQL & SQLite migration files
│   ├── seeds/            # Reference SQL seed data
│   └── schema.sql        # Normalized PostgreSQL schema
├── uploads/              # Image uploads (complaints/, businesses/)
├── API_DOCS.md           # Full REST API documentation
├── .env.example
└── README.md
```

---

## API Documentation

See [API_DOCS.md](./API_DOCS.md) for full endpoint details, auth headers, request payloads, and response formats.

---

## External Service Notes

- **Map Tiles**: Uses free OpenStreetMap tiles by default (`VITE_MAP_TILE_URL`). Override in `.env` for Mapbox/Carto/enterprise tile providers.
- **Browser Geolocation**: Falls back gracefully to click-on-map pin placement or manual latitude/longitude input when permission is denied.
