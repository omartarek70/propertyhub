# PropertyHub - Real Estate & Property Management

A working demo of a property management platform for landlords, property managers and real-estate companies:
units and properties, lease contracts with renewals, rent collection with arrears tracking, maintenance
requests, and owner statements.

**Live demo:** https://propertyhub-nine-puce.vercel.app

> **Live demo note:** The hosted demo serves its API from a Vercel function inside this repo (`frontend/api/`): a JavaScript port of the endpoints below, seeded with demo data in memory. The ASP.NET Core + EF Core backend in `backend/` is the full implementation and runs locally; the hosted demo does not run that backend.


## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Manager (full access) | manager@propertyhub.demo | Demo@12345 |
| Owner (own portfolio only) | owner@propertyhub.demo | Demo@12345 |
| Tenant (own unit only) | tenant@propertyhub.demo | Demo@12345 |

![Dashboard](docs/screenshots/dashboard.png)

## What is built

- **Dashboard** - occupancy, monthly rent roll, collected this month, arrears, 6-month billed vs collected
  chart, unit mix, leases needing renewal and open maintenance.
- **Units** - unit register with property, layout, area, rent, current tenant, lease end and status
  (occupied / vacant / under maintenance), filters and search; managers can add units.
- **Leases** - contract register with start and end dates, deposit, monthly rent, days to expiry, outstanding
  balance and status (active / expiring / expired). Creating a lease generates one invoice per month of the
  term and marks the unit occupied. Renewal extends the term, optionally changes the rent, and generates the
  invoices for the extension. Overlapping leases on the same unit are rejected.
- **Rent collection** - invoices per lease per month, partial payments, payment method and reference,
  automatic status (paid / partial / unpaid / overdue) and per-invoice balance.
- **Maintenance** - request board (open / in progress / resolved) with priority, reporter and cost; moving a
  request into progress puts the unit under maintenance, resolving it releases the unit.
- **Owners** - owner accounts with a statement: rent roll, collected in the last 90 days, arrears,
  maintenance cost, properties and recent invoices.
- **Roles** - manager sees everything; an owner sees only their own properties, units, leases, invoices and
  maintenance; a tenant sees only their own lease, invoices and can open maintenance requests.

![Rent collection](docs/screenshots/rent-collection.png)

## Stack

| Layer | Technology |
| --- | --- |
| API | ASP.NET Core 8 Web API (C#), JWT bearer auth with role claims, PBKDF2 password hashing |
| Data | Entity Framework Core 8; PostgreSQL in production, SQLite locally |
| Frontend | Angular 20, standalone components, signals, route-level lazy loading, no UI framework |

## Data model

`Owner -> Property -> Unit -> Lease -> Invoice -> Payment`, plus `Tenant` and `MaintenanceRequest`.
Every query is scoped by role: an owner's requests are filtered by property ownership, a tenant's by their
leases.

## Run locally

```bash
# API (http://localhost:5199, SQLite file created and seeded on first run)
cd backend/PropertyHub.Api
dotnet restore
dotnet run

# Frontend (http://localhost:4200)
cd frontend
npm install
npm start
```

The API seeds demo data on first start when the database is empty. Set `DATABASE_URL` to a PostgreSQL
connection string (or URI) to use Postgres instead of SQLite, and `JWT_KEY` to override the development
signing key.

## Deploy

- **API**: `backend/PropertyHub.Api/Dockerfile` builds and runs the API on port 8080. Environment variables:
  `DATABASE_URL` (Postgres URI or Npgsql connection string), `JWT_KEY`.
- **Frontend**: `npm run build` produces `dist/frontend/browser`; the API base URL for production is set in
  `frontend/src/app/core/api-base.ts`.

## Not included

This is a demo, not a production system: no email or SMS sending, no file uploads (lease PDFs, photos), no
payment gateway integration, no audit log, and the seeded passwords are shared demo credentials.
