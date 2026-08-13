# UAP Report Tracker

A federal law enforcement UAP report tracking web application with RBAC, report lifecycle management, audit logging, search/filter, and export capabilities.

**Source PRD / Epic:** https://bytecubed.atlassian.net/wiki/spaces/EA/pages/4697489410/PRD+UAP+Report+Tracking+Application+for+Federal+Law+Enforcement+2026-08-12

**Live site:** https://AgileDefenseEmbeddedAI.github.io/uap-report-tracker-prototype-6/ (deployed from the default branch via GitHub Pages)

> This is an auto-generated prototype. A primary build workflow builds the
> foundation directly on the default branch; follow-on tickets live as GitHub issues
> and [Claude Code](https://github.com/anthropics/claude-code-action) implements each
> one as a pull request. Pull requests are merged by a human. Every push to the default
> branch deploys to GitHub Pages (`.github/workflows/pages.yml`). See `CLAUDE.md`.

---

## Running

### Prerequisites

- Node.js 20+
- npm 9+

### Install dependencies

```bash
npm install
```

### Development (both API + frontend)

```bash
npm run dev
```

This starts:
- **API server** on `http://localhost:3001` (Express + SQLite)
- **Frontend dev server** on `http://localhost:5173` (React + Vite)

Vite proxies all `/api` requests to the Express server automatically.

### Production build (static files for GitHub Pages)

```bash
npm run build
```

Builds the React frontend into `dist/` at the project root. The GitHub Pages workflow (`pages.yml`) runs this command on every push to `main`.

### Run production server

```bash
npm start
```

Serves the built frontend and API from the same Express process on port 3001. Set `NODE_ENV=production`.

---

## Demo Credentials

The database is seeded on first run with three test accounts:

| Username    | Password     | Role           |
|-------------|--------------|----------------|
| `admin`     | `Admin123!`  | Administrator  |
| `reviewer`  | `Review123!` | Reviewer       |
| `submitter` | `Submit123!` | Submitter      |

All accounts use the same TOTP secret (`JBSWY3DPEHPK3PXP`). The MFA page auto-fills the current code from the `/api/v1/auth/totp-demo` endpoint in development. Remove this endpoint before any production deployment.

On GitHub Pages the app runs in **Demo Mode** using static mock data — no backend required.

---

## Architecture

```
/
├── server/          Express REST API (TypeScript)
│   └── src/
│       ├── migrations/  SQL schema files (applied at startup)
│       ├── routes/      auth, reports, users, audit
│       ├── middleware/  session auth
│       ├── db.ts        SQLite connection + migration runner
│       ├── seed.ts      Initial data (3 users, 10 reports)
│       ├── app.ts       Express app factory
│       └── index.ts     Entry point
│
└── client/          React 18 + Vite + Tailwind (TypeScript)
    └── src/
        ├── api/         API client + mock data layer
        ├── context/     Auth context
        ├── components/  NavBar, StatusBadge, ProtectedRoute
        └── pages/       Login, MFAVerify, Dashboard, ReportList,
                         ReportDetail, NewReport, AuditLog
```

## Stack

| Layer       | Technology                                      |
|-------------|-------------------------------------------------|
| Backend     | Node.js 20, Express 4, TypeScript 5             |
| Database    | SQLite via `better-sqlite3`                     |
| Auth        | `bcrypt` passwords, `otplib` TOTP, `express-session` |
| Frontend    | React 18, React Router v6, Vite 5               |
| Styling     | Tailwind CSS 3, Agile Defense design tokens     |
| Testing     | Vitest, Supertest                               |

## Follow-on Work (filed as issues after primary build)

1. Implement RBAC middleware and role-gated API route protection
2. Build report creation form with media attachment upload
3. Implement report lifecycle status transitions with annotation history
4. Build search, filter, and report list view
5. Implement report linking (related reports) feature
6. Add report and search-result export in PDF and CSV formats
7. Build Administrator audit log viewer UI
