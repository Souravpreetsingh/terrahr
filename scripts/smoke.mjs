import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EMAIL = process.env.ADMIN_EMAIL ?? "info@freelancersbix.com";
const PASSWORD = process.env.ADMIN_PASSWORD ?? "Fbx@2026!";

const OUT = "shots/audit";
mkdirSync(OUT, { recursive: true });

const routes = [
  "/dashboard",
  "/employees",
  "/employees/1",
  "/employees/1/edit",
  "/employees/new",
  "/attendance",
  "/attendance/records",
  "/attendance/calendar",
  "/attendance/shifts",
  "/leave",
  "/leave/requests",
  "/leave/calendar",
  "/leave/types",
  "/leave/types/new",
  "/leave/types/1/edit",
  "/wfh",
  "/wfh/requests",
  "/wfh/calendar",
  "/payroll",
  "/payroll/processing",
  "/payroll/review",
  "/payroll/history",
  "/payroll/payslips",
  "/payroll/salaries",
  "/payroll/structures",
  "/payroll/structures/new",
  "/payroll/structures/1",
  "/hiring",
  "/hiring/jobs",
  "/hiring/jobs/new",
  "/hiring/candidates",
  "/hiring/candidates/new",
  "/hiring/interviews",
  "/onboarding",
  "/expenses",
  "/expenses/claims",
  "/expenses/claims/new",
  "/support",
  "/support/tickets",
  "/support/tickets/new",
];

const failures = [];
const consoleErrors = [];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

try {
  // Login page must be a real sign-in form, not a demo account picker.
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  const loginText = await page.locator("body").innerText();
  if (!loginText.includes("Welcome back")) {
    failures.push({ route: "/login", issue: "Sign-in heading is missing" });
  }
  if (loginText.includes("Choose your sign-in account")) {
    failures.push({ route: "/login", issue: "Demo account picker is still present" });
  }
  if (/demo password/i.test(loginText)) {
    failures.push({ route: "/login", issue: "Demo password hint is still present" });
  }
  if ((await page.locator('form input[name="email"]').count()) !== 1) {
    failures.push({ route: "/login", issue: "Email field is missing" });
  }
  if ((await page.locator('form input[name="password"]').count()) !== 1) {
    failures.push({ route: "/login", issue: "Password field is missing" });
  }

  // Administrator sign-in.
  await page.fill('input[name="email"]', EMAIL);
  await page.fill('input[name="password"]', PASSWORD);
  await page.click('form button[type="submit"]');
  try {
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 20000 });
  } catch {
    failures.push({
      route: "/login",
      issue: `Administrator sign-in did not reach /dashboard (${page.url()})`,
    });
  }

  // Authenticated route audit.
  for (const route of routes) {
    try {
      const response = await page.goto(`${BASE}${route}`, {
        waitUntil: "domcontentloaded",
        timeout: 30000,
      });
      const status = response?.status() ?? 0;
      const pathname = new URL(page.url()).pathname;
      if (status !== 200 || pathname !== route) {
        failures.push({ route, actualPath: pathname, status, issue: "Unexpected response" });
      }
    } catch (error) {
      failures.push({ route, issue: error instanceof Error ? error.message : String(error) });
    }
  }

  // Signed-out access must go back to sign-in.
  await context.clearCookies();
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  if (new URL(page.url()).pathname !== "/login") {
    failures.push({
      route: "/dashboard",
      issue: `Signed-out request did not redirect to /login (${page.url()})`,
    });
  }
} finally {
  await browser.close();
}

console.log(`Checked ${routes.length} authenticated routes.`);
if (consoleErrors.length) {
  console.log(`Console errors: ${consoleErrors.length}`);
  for (const error of consoleErrors.slice(0, 10)) console.log(`  - ${error}`);
}
if (failures.length) {
  console.log(`Failures: ${failures.length}`);
  for (const failure of failures) console.log(`  - ${JSON.stringify(failure)}`);
  process.exitCode = 1;
} else {
  console.log("All clean-workspace checks passed.");
}
