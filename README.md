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
NEON_REALTIME_URL=wss://…          # Neon Realtime WebSocket URL
NEON_REALTIME_SECRET=…             # Neon Realtime shared secret (server only)
```

`NEON_REALTIME_URL` and `NEON_REALTIME_SECRET` come from
`neon env pull --service postgres --service realtime` after Realtime is enabled
on the branch. Only the URL is ever sent to the browser; the secret stays on the
server and seals the feed query.

## Administrator account

The database starts with one administrator and no sample employees or transactions.

| Role | Email | Temporary password |
| --- | --- | --- |
| HR Admin | `info@freelancersbix.com` | `Fbx@2026!` |

Run the seed with `ADMIN_PASSWORD` set to choose a different password:

```bash
ADMIN_PASSWORD='your-strong-password' node --env-file=.env.local scripts/seed.mjs
```

Then add real employees from **Employees → Add employee**.

## Employee sign-in

Only people HR adds by work email get an account. There is no shared employee
password and no self-registration.

- When HR adds an employee, the app generates a unique 16-character temporary
  password and shows it once. Share it privately; it is stored only as a hash.
- The temporary password can sign in, but it opens **Choose your password** and
  nothing else. Workspace pages and server actions are gated until the person
  picks their own password (12+ characters, letters and numbers).
- Changing a password invalidates every other session for that account.
- Five failed attempts lock the account for 15 minutes. The message is the same
  for unknown emails, so the form cannot be used to discover who has an account.
- Editing an employee's email updates the sign-in email and signs out old
  sessions. Setting a new temporary password from the profile also forces a
  change at next sign-in.

## Organisation model

The workspace is configured from the public FreelancersBix website, not invented
product data:

- **Eight departments** — the seven service lines (Foreign Accounting, Business
  Research, Startup Support, Data & Analysis, Writing & Editing, Academic
  Research, Admin & Digital) plus People & Operations.
- **Remote-first configuration** — "Remote, IN" defaults, client-cover shifts,
  and leave policies for a team working from anywhere in India.
- **The delivery model from the site** — every job has a written scope and a
  second person who checks it before delivery. This appears in onboarding tasks
  and in the support/review workflows.

Only the organisation structure is seeded. Employees, attendance, leave
requests, payroll runs, candidates, expenses and support tickets start empty and
are created by your team.

## Product areas

The root route (`/`) opens the sign-in page. Successful sign-in routes each role
to its own workspace. The former `/welcome` route redirects to sign-in for
compatibility.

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
src/app/(auth)/change-password  First sign-in password change
src/app/(app)               Authenticated shell + all product routes
src/app/(app)/me            Employee self-service
src/app/api/live-updates    Sealed-query renewal for the live feed
src/components/realtime     Live workspace feed (Neon Realtime)
src/components/ui           UI kit
src/components/layout       Sidebar, topbar, navigation
src/db/schema.ts            Drizzle schema (24 tables)
src/lib/auth.ts             Session-backed auth helpers
src/lib/session.ts          HMAC-signed cookie sessions
src/lib/realtime.ts         Server-side live query + seal
src/lib/actions             Server actions per module
scripts/schema.sql          Applied DDL
scripts/seed.mjs            Clean organisation setup (no sample people)
```

Authentication uses scrypt password hashing and a signed, http-only session
cookie. `src/proxy.ts` (Next.js 16 proxy) protects every route and routes each
role to its own workspace.

The dashboard also carries a **Live workspace feed** backed by Neon Realtime.
The production query is defined and sealed on the server, the browser only
receives the sealed capability, and writes return `pg_current_xact_id()` so the
sender's optimistic row is confirmed by `awaitTxId()`. Sealed queries expire
after about a minute; `src/app/api/live-updates/live-query/route.ts` renews the
same query without blocking on other server actions.

Employee self-service has dedicated attendance, leave, WFH, payroll, expense,
and support pages, including request forms, payslip details, and ticket
conversations. Older deep links that do not yet have a standalone screen land
on the matching module page rather than a 404. Unknown module paths still show
the not-found page.

### Database reset

Destructive — recreates the schema and loads the clean FreelancersBix
configuration with one administrator:

```bash
node --env-file=.env.local scripts/db-setup.mjs
node --env-file=.env.local scripts/seed.mjs
```

This removes every employee record and every attendance, leave, payroll,
hiring, expense and support record.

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
