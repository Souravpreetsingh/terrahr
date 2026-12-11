# Deploying TerraHR to Cloudflare Pages

This guide outlines the step-by-step process for deploying the **TerraHR** application to **Cloudflare Pages**.

---

## Prerequisites

1. A **Cloudflare Account** ([Sign up here](https://dash.cloudflare.com/sign-up)).
2. A **Neon Postgres Database** instance (with your `DATABASE_URL`).
3. **Node.js** (v18 or higher) and `npm` installed locally.
4. Your project pushed to a Git provider (**GitHub** or **GitLab**).

---

## Option 1: Deploy via Cloudflare Dashboard (Recommended for Git Workflows)

### Step 1: Push Code to GitHub / GitLab
Make sure all your latest code (including `wrangler.toml` and updated `package.json`) is committed and pushed to a remote repository.

### Step 2: Create a Cloudflare Pages Project
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. In the sidebar, navigate to **Workers & Pages** > **Create application**.
3. Select the **Pages** tab and click **Connect to Git**.
4. Choose your GitHub/GitLab account and select the **`terrahr`** repository.
5. Click **Begin setup**.

### Step 3: Configure Build Settings
Set the following build configuration:

- **Project name**: `terrahr` (or your preferred name)
- **Production branch**: `main` (or `master`)
- **Framework preset**: `Next.js (Static HTML Export)` or `None`
- **Build command**: `npm run cf:build`
- **Build output directory**: `.vercel/output/static`

### Step 4: Add Environment Variables
Before clicking deploy, expand **Environment variables (advanced)** and add:

| Variable Name | Value | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql://...` | Your Neon database connection URL |
| `AUTH_SECRET` | `your-secure-random-secret` | 32+ character secret key for session HMAC |
| `NODE_VERSION` | `20.10.0` | Recommended Node runtime version for builds |

> ⚠️ **Important**: In Cloudflare Pages Settings > **Functions** > **Compatibility flags**, ensure `nodejs_compat` flag is added if not present.

### Step 5: Save and Deploy
Click **Save and Deploy**. Cloudflare Pages will fetch your code, run `npm run cf:build`, and deploy your application.

---

## Option 2: Deploy via Command Line (Wrangler CLI)

If you prefer deploying directly from your local terminal:

### Step 1: Install Dependencies
```bash
cd terrahr
npm install
```

### Step 2: Login to Cloudflare CLI
```bash
npx wrangler login
```

### Step 3: Build & Deploy
```bash
# Build the Cloudflare Pages output
npm run cf:build

# Deploy to Cloudflare Pages
npx wrangler pages deploy .vercel/output --project-name terrahr
```

### Step 4: Set Production Secrets via CLI
```bash
npx wrangler pages secret put DATABASE_URL --project-name terrahr
npx wrangler pages secret put AUTH_SECRET --project-name terrahr
```

---

## Database Migration & Setup

Before your app works on production:

1. Ensure your Neon database tables are created:
   ```bash
   npm run db:setup
   ```
2. (Optional) Seed demo data into your production database:
   ```bash
   npm run db:seed
   ```

---

## Verification & Troubleshooting

- **Database Connection Issues**: Verify that `DATABASE_URL` is correct and includes `sslmode=require`.
- **Authentication / Cookie Issues**: Ensure `AUTH_SECRET` is defined in Cloudflare environment variables.
- **Node.js API Support**: Cloudflare supports Node.js primitives via `nodejs_compat`. Ensure this flag is active under **Settings > Functions > Compatibility flags**.
