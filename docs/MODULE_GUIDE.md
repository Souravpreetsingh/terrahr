# FreelancersBix module build guide

Internal guide for parallel module work. Read this before writing code, then read
`src/app/(app)/employees/page.tsx`, `src/app/(app)/employees/[id]/page.tsx`,
`src/app/(app)/dashboard/page.tsx`, `src/lib/actions/employees.ts`, and
`src/components/employees/employee-form.tsx` as the reference implementation.

## Project

- Next.js 16.5.1 App Router, React 19, Tailwind CSS v4, Drizzle ORM on Neon HTTP.
- Run from `terrahr/`. Dev server may already be running on port 3000 — do NOT start
  another one and do NOT run `npm run build` (parallel builds corrupt `.next`).
- Type check with `npx tsc --noEmit` and fix only errors in your own files.
- There is no git. Do not delete or rewrite files outside your assigned area.
- Database schema is `src/db/schema.ts` (source of truth). Do not edit schema,
  `scripts/**`, `src/db/**`, `src/lib/auth.ts`, `src/lib/session.ts`,
  `src/app/globals.css`, `src/app/layout.tsx`, or shared files in
  `src/components/ui/**` and `src/components/layout/**`. If the UI kit lacks
  something, create a module-local component instead.
- Seeded data is real. Never hard-code counts or rows; query the DB. The demo date
  is December 2026 and data is relative to the current date.
- Website: FreelancersBix — warm, editorial, calm. INR currency, Asia/Kolkata
  timezone, remote-first team across India (Chandigarh, Mohali, Bengaluru, Pune,
  Kochi and other Indian cities).

## Next.js 16 rules (breaking changes)

- Dynamic APIs are async: `const params = await props.params;` and
  `const search = await props.searchParams;`. Pages use typed props:
  `export default async function Page(props: PageProps<"/leave/requests/[id]">)`.
- `cookies()` is async. Only use auth helpers below.
- Proxy route protection already exists in `src/proxy.ts`. Do not add middleware.
- `cacheComponents` is off; pages are dynamic when they use cookies.
- Server actions live in `src/lib/actions/<module>.ts` with `"use server"` at top.
- After mutations call `revalidatePath` for every affected route, then
  `redirect(...)` when appropriate. Never put `redirect()` inside try/catch.
- `useActionState` comes from `react`, form pending state from `react-dom`.
- Params in `href` strings must be encoded where user content is involved.

## Auth

```ts
import { requireHr, requireUser, assertHr, getCurrentUser } from "@/lib/auth";
```

- HR pages/actions: `await requireHr()` / `await assertHr()`.
- Employee self-service pages: `const user = await requireUser();` then use
  `user.employeeId`.
- Employee actions: `const user = await getCurrentUser(); if (!user) throw new Error("Not authorised");`
- `/me/*` pages must only read rows owned by `user.employeeId`. HR can approve
  anything; employees can only cancel their own pending requests or reply to their
  own tickets.

## UI kit (import, don't edit)

```
@/components/ui/page-header      PageHeader
@/components/ui/card             Card, CardHeader, CardBody
@/components/ui/stat-card        StatCard, KeyValue, MoneyRow
@/components/ui/badge            Badge, StatusBadge
@/components/ui/avatar           Avatar
@/components/ui/button           Button, buttonClass
@/components/ui/icon             Icon
@/components/ui/form             Label, Input, Textarea, Select, Field, FormGrid,
                                 FormSection, SearchField, FilterLink
@/components/ui/table            TableWrap, THead, TBody, TR, TH, TD, TableEmpty
@/components/ui/tabs             Tabs
@/components/ui/progress         Progress, ProgressRow
@/components/ui/empty-state      EmptyState
@/components/ui/alert            Alert
@/components/ui/pagination       Pagination
```

Helpers in `@/lib/utils`: `cn`, `formatINR`, `formatNumber`, `formatDate`,
`formatDateLong`, `formatTime`, `formatDateTime`, `relativeTime`, `todayISO`,
`monthStartISO`, `monthName`, `addDaysISO`, `daysBetweenISO`, `minutesToHours`,
`initials`, `fullName`, `statusTone`, `statusLabel`, `pct`, `avatarStyle`,
`parseNumber`, `parseId`.

Visual language:
- Cards: `rounded-lg bg-surface-container-lowest border border-outline-variant/15 soft-shadow`.
- Page top: `PageHeader` with eyebrow, title, description, actions.
- Section headers use `font-headline`.
- Primary buttons green; secondary white outlined; danger for destructive.
- Status pills always via `StatusBadge` / `Badge tone`.
- Tables inside `Card` with `TableWrap`; include a `TableEmpty` row.
- Use Material Symbols names (e.g. `calendar_month`, `payments`). Common icons
  must be valid names.
- Responsive: 1 col mobile, 2–4 col desktop. Tables scroll horizontally.
- No `alert()`/`confirm()` for primary flows. Inline confirmations via form
  buttons or small client components.
- Prefer server-rendered forms (progressive enhancement) with `<form action={action}>`.
- Use `useActionState` only when you need validation errors or pending UI.

## Route + file ownership

Only create/edit files in your assigned folders. Each module should provide its own
`layout.tsx` with a `Tabs` sub-navigation only if useful; the global sidebar already
handles top-level nav. Do not edit `src/components/layout/nav.ts` unless a link is
missing (report it instead).

## Required quality bar

- Every page query real data and handles the empty case.
- Every button/link goes somewhere real and works.
- Approval actions must update statuses, decision fields, balances/totals where
  relevant, activity feed (`activities`), and revalidate affected pages.
- Forms validate required fields server-side and surface friendly errors.
- Include search/filter/pagination on directories with >10 rows.
- Include success feedback after mutations (query param banner or redirect).
- Keep pages visually rich like the Stitch designs: stat cards, split layouts,
  progress bars, avatars, badges, timelines — but do not invent fake numbers.
- Do not leave TODO placeholders or "coming soon" screens.

## Seeded data facts

- 25 employees across 5 departments, 2 HR admins, employee logins for all.
- Attendance exists for ~60 days with today's records. Today's employee record for
  Marcus Chen has clock-in and no clock-out.
- Leave: 12 pending requests, WFH: 7 pending, expenses: 9–10 pending (~₹1.86L),
  support: 5 open/in-progress tickets.
- Payroll runs: Sep + Oct 2026 paid, November 2026 in_review, December 2026 draft.
- Hiring: several open jobs, candidates across stages, interviews scheduled.
- Onboarding: scheduled/in_progress checklists with JSON task arrays.
