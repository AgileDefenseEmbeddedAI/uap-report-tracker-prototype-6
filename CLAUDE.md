# Prototype guide for Claude Code

A federal law enforcement UAP report tracking web application with RBAC, report lifecycle management, audit logging, search/filter, and export capabilities.

The source PRD / Epic: https://bytecubed.atlassian.net/wiki/spaces/EA/pages/4697489410/PRD+UAP+Report+Tracking+Application+for+Federal+Law+Enforcement+2026-08-12

## How this repo is built

This prototype is built in two phases:

1. **Primary build** — `.github/workflows/build.yml` runs you (Claude Code) once to
   build as much of the product as possible, committed directly to the default branch.
2. **Follow-on issues** — after the primary build, each item below is filed as a GitHub
   issue. `.github/workflows/claude.yml` then runs you to implement that one issue as an
   incremental change on top of the default branch and open a pull request. Those pull
   requests are reviewed and merged by a human — do not merge them yourself.

## Live deployment (GitHub Pages)

`.github/workflows/pages.yml` deploys this repo to GitHub Pages on every push to the
default branch, publishing to https://AgileDefenseEmbeddedAI.github.io/uap-report-tracker-prototype-6/. The deploy auto-detects what to serve: it
builds a Node project that has a `build` script and publishes its output (`dist`/`build`/
`out`/`public`), otherwise it serves a static directory containing `index.html`, and
otherwise falls back to a landing page generated from the README. **To make the live site
useful, give the prototype a web-servable front end**: a `build` script that emits static
files into one of those directories, or a static `index.html` at the repo root or in
`public/`. A pure backend with no static entry point still deploys (the README fallback),
it just won't show the product.

## Planned follow-on work

These will be filed as issues after the primary build, so you don't need to complete
them during the primary build — just leave a clean foundation they can build on:

1. Implement RBAC middleware and role-gated API route protection
2. Build report creation form with media attachment upload
3. Implement report lifecycle status transitions with annotation history
4. Build search, filter, and report list view
5. Implement report linking (related reports) feature
6. Add report and search-result export in PDF and CSV formats
7. Build Administrator audit log viewer UI

## Design system

This repo ships the **Agile Defense design system** as a Claude Code skill at
`.claude/skills/agile-defense-design/`. Use it for **all** UI you build so the prototype
looks on-brand from the first build, not generic:

- Read `.claude/skills/agile-defense-design/SKILL.md` and `README.md` first — they carry
  the brand context, voice, and visual foundations.
- Import `.claude/skills/agile-defense-design/colors_and_type.css` before your own styles
  to inherit the color/type/spacing tokens and `.t-*` semantic type classes.
- Reuse the authored patterns in `reference/component-library.html` and the `ui_kits/`
  (marketing + Agile Labs) rather than inventing new components.
- Pull logos, capability icons, and photography from the skill's `assets/`.

**Hard brand rules:** deep navy (`#061033`) or white canvases with navy (`#0b2451`) cards;
a single red accent (`#d23c3a`); Helvetica Neue (fall through Helvetica → Arial); **sharp
corners — no rounded cards**; no shadows (rely on contrast); no emoji; no exclamation points.

## Tech stack & conventions

## Stack & Conventions

**Runtime:** Node.js 20+ with TypeScript throughout.

**Backend:** Express.js REST API (`/api/v1/...`). Use `express-validator` for input validation.

**Database:** SQLite via `better-sqlite3` for zero-infrastructure portability during prototyping. Schema migrations managed with plain numbered SQL files applied at startup.

**Auth:** Simulate MFA with a two-step flow: username/password (bcrypt hashed) → TOTP code verified via `otplib`. Sessions via `express-session` with in-memory store. Three seeded roles: `Submitter`, `Reviewer`, `Administrator`.

**Frontend:** React 18 + Vite. Use React Router v6 for client-side routing. Tailwind CSS for styling. Fetch API for backend calls (proxy via Vite dev server config). No heavy component library — keep it lean.

**File attachments:** Store uploaded media in a local `uploads/` directory (multer). Reference by filename in DB.

**Export:** `pdfkit` for PDF generation; Node.js built-in streams for CSV.

**Audit log:** Every DB-mutating API handler writes a row to an `audit_log` table (user_id, action, resource_type, resource_id, timestamp, ip_address). Logs are append-only (no DELETE/UPDATE route exposed).

**Testing:** Vitest for unit tests; Supertest for API integration tests. Run with `npm test`.

**Dev startup:** `npm run dev` starts both API (port 3001) and Vite dev server (port 5173) via `concurrently`. `npm run build` produces a production bundle served by Express.

**Seed data:** On first run, seed 3 users (one per role), 10 sample UAP reports in various statuses, and pre-linked report pairs.

**Security notes for prototype:** HTTPS termination, FedRAMP, and zero-trust are out of scope for the prototype but the code should note where these controls would be applied in production (comments in relevant files).

## Working agreement

- Build the simplest thing that satisfies the goal — this is a prototype, not
  production. Favor a working end-to-end slice over breadth.
- Keep the project runnable at every step. Document any new setup/run command in the
  README under a "Running" section.
- For follow-on issues, open one pull request per issue and reference the issue with
  "Closes #<number>". Never merge your own pull request.
- Don't introduce secrets or external services that require credentials the repo
  doesn't have.
