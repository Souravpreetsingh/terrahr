# Deploying FreelancersBix HR to Cloudflare Workers

The app deploys as a Cloudflare Worker using
[`@opennextjs/cloudflare`](https://opennext.js.org/cloudflare). The Worker is
named **`terrahr`** and is live at:

**https://terrahr.databasefreelancers01.workers.dev**

`@cloudflare/next-on-pages` (Pages) is not used: it is not compatible with
Next.js 16 and fails on Windows. OpenNext builds a standard Workers script plus
static assets.

---

## Prerequisites

1. A Cloudflare account with Workers enabled.
2. A Neon Postgres database (`DATABASE_URL`).
3. Node.js 20+ and `npm`.
4. `wrangler` authenticated (`npx wrangler login`) or `CLOUDFLARE_API_TOKEN`
   set in the environment.

---

## Configuration

`wrangler.toml` points the Worker at the OpenNext output:

```toml
name = "terrahr"
main = ".open-next/worker.js"
compatibility_date = "2024-12-30"
compatibility_flags = ["nodejs_compat"]

[assets]
directory = ".open-next/assets"
binding = "ASSETS"
```

`open-next.config.ts` holds the OpenNext Cloudflare settings.

---

## Deploy from the command line

```bash
cd terrahr
npm install
npm run cf:build     # opennextjs-cloudflare build
npm run cf:deploy    # build + wrangler deploy
```

`cf:preview` builds and runs the Worker locally with `wrangler dev`.

### Set production secrets

Secrets are stored on the Worker, not in the repo:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put AUTH_SECRET
```

Use the values from the Neon console and a long random `AUTH_SECRET`.

---

## Database setup

Run these against the same Neon database the Worker uses:

```bash
npm run db:setup     # apply schema
npm run db:seed      # load the clean FreelancersBix workspace (one admin, no sample people)
```

Both are destructive/reseeding operations — see `README.md` before running them
on production.

---

## Verification

```bash
curl -I https://terrahr.databasefreelancers01.workers.dev/login
```

Expected: `200` for `/login`; `/` redirects to `/login`; protected routes redirect
to `/login?next=…` when signed out.

Sign in with a seeded account (see `README.md`). If sign-in fails after a
redeploy, confirm `DATABASE_URL` and `AUTH_SECRET` are present on the Worker and
that the seed was run against that database.

---

## Troubleshooting

- **`nodejs_compat` errors** — keep the flag in `wrangler.toml`; the Neon driver
  needs Node primitives.
- **Database connection errors** — `DATABASE_URL` must include `sslmode=require`
  and point at a pooled Neon connection.
- **Session resets after deploy** — changing `AUTH_SECRET` invalidates existing
  cookies. Sign in again.
- **Stale assets** — re-run `npm run cf:deploy`; the build copies `.open-next/assets`
  into the Worker output.
