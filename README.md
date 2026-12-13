# FreelancersBix — People & Operations

The HR workspace for **FreelancersBix**, the remote-first team behind
[freelancersbix.com](https://freelancersbix.com): bookkeeping, business research,
startup support, data and analysis, writing, academic research, and admin support
for clients worldwide. Working since 2020, incorporated in 2022, based in India.

Built with Next.js 16, React 19, Tailwind CSS v4 and Neon Postgres (Drizzle ORM).

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Environment lives in `.env.local`:

```
DATABASE_URL=postgresql://…        # Neon pooled connection
AUTH_SECRET=…                      # HMAC signing secret
```

## Demo accounts

Every seeded employee can sign in with the password **`Bix@2020`**.

| Role | Email |
| --- | --- |
| HR Admin | `simran.kaur@freelancersbix.com` |
| Employee | `harpreet.singh@freelancersbix.com` |

## Organisation model

The seed is modelled on the public FreelancersBix website, not invented product
data:

- **Eight departments** — the seven service lines (Foreign Accounting, Business
  Research, Startup Support, Data & Analysis, Writing & Editing, Academic
  Research, Admin & Digital) plus People & Operations.
- **A 25-person remote team** across India, with `@freelancersbix.com` work
  emails, leads per service line, and open roles taken from the careers page.
- **The delivery model from the site** — every job has a written scope and a
  second person who checks it before delivery. This appears in onboarding tasks
  and in the support/review workflows.
- **Clients worldwide** — attendance shifts include a client-cover window, and
  expenses cover research travel, reference databases and home-office equipment
  rather than office-only perks.

All names, salaries and personal details are still sample data. Replace individual
records in the app, or edit `scripts/seed.mjs` before reseeding.

## Product areas

The root route (`/`) opens the sign-in page. Choose an HR administrator or
employee account; successful sign-in routes each role to its own workspace.
The former `/welcome` route redirects to sign-in for compatibility.

HR administrator:

- Dashboard with live workforce, attendance, approvals and activity
- Employee directory, profiles, add/edit employee
- Attendance dashboard, daily records, monthly calendar, employee history, HR corrections, and shift assignment
- Leave dashboard, request review and decisions, calendar, balances, and editable policies
- Work-from-home dashboard, request review and decisions, and calendar
- Payroll dashboard, draft-run processing, payslip generation, review/approval,
  payout history, employee payslip details, salary records and editable structures
- Hiring dashboard, job creation/editing, candidate intake and stage pipeline, interviews and feedback,
  offer management, candidate conversion, and onboarding handoff
- Onboarding dashboard and checklists
- Expense dashboard, claims and approvals
- Support helpdesk, ticket triage and creation, employee conversations, assignment
  and status/priority management

Employee self-service (`/me/*`):

- Personal dashboard with attendance, leave balances, payslip, requests, timeline
- Clock in/out and attendance history
- Leave and WFH applications, balances and request tracking
- Payslips and salary information
- Expense claims and submissions
- Support tickets and conversations

## Architecture

```
src/app/(auth)/login        Sign in
src/app/(app)               Authenticated shell + all product routes
src/app/(app)/me            Employee self-service
src/components/ui           UI kit
src/components/layout       Sidebar, topbar, navigation
src/db/schema.ts            Drizzle schema (23 tables)
src/lib/auth.ts             Session-backed auth helpers
src/lib/session.ts          HMAC-signed cookie sessions
src/lib/actions             Server actions per module
scripts/schema.sql          Applied DDL
scripts/seed.mjs            FreelancersBix organisation data
```

Authentication uses scrypt password hashing and a signed, http-only session
cookie. `src/proxy.ts` (Next.js 16 proxy) protects every route and routes each
role to its own workspace.

Employee self-service has dedicated attendance, leave, WFH, payroll, expense,
and support pages, including request forms, payslip details, and ticket
conversations. Older deep links that do not yet have a standalone screen land
on the matching module page rather than a 404. Unknown module paths still show
the not-found page.

### Database reset

Destructive — replaces all demo data with the FreelancersBix organisation:

```bash
node --env-file=.env.local scripts/db-setup.mjs
node --env-file=.env.local scripts/seed.mjs
```

## Deployment

The app deploys to Cloudflare Workers via OpenNext:

```bash
npm run cf:build
npm run cf:deploy
```

See `DEPLOYMENT.md` for Worker configuration, secrets and the live URL.

## Verification

```bash
npx tsc --noEmit
npm run build
node scripts/smoke.mjs      # requires dev server; audits every route
```

The visual QA screenshots live in `shots/` (local only).
