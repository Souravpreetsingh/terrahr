import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "shots/audit";
mkdirSync(OUT, { recursive: true });

const hrRoutes = [
  "/",
  "/dashboard",
  "/employees",
  "/employees/1",
  "/employees/1/edit",
  "/employees/new",
  "/attendance",
  "/attendance/records",
  "/attendance/calendar",
  "/attendance/1",
  "/attendance/shifts",
  "/leave",
  "/leave/requests",
  "/leave/requests/1",
  "/leave/calendar",
  "/leave/types",
  "/leave/types/new",
  "/leave/types/1/edit",
  "/wfh",
  "/wfh/requests",
  "/wfh/requests/1",
  "/wfh/calendar",
  "/payroll",
  "/payroll/processing",
  "/payroll/review",
  "/payroll/history",
  "/payroll/payslips",
  "/payroll/payslips/1",
  "/payroll/salaries",
  "/payroll/salaries/2",
  "/payroll/structures",
  "/payroll/structures/new",
  "/payroll/structures/1",
  "/hiring",
  "/hiring/jobs",
  "/hiring/jobs/new",
  "/hiring/jobs/1",
  "/hiring/jobs/1/edit",
  "/hiring/candidates",
  "/hiring/candidates/new",
  "/hiring/candidates/1",
  "/hiring/interviews",
  "/hiring/interviews/new?candidateId=1&jobId=1",
  "/hiring/interviews/1",
  "/hiring/offers/1",
  "/hiring/convert/1",
  "/onboarding",
  "/onboarding/1",
  "/expenses",
  "/expenses/claims",
  "/expenses/claims/1",
  "/expenses/claims/new",
  "/support",
  "/support/tickets",
  "/support/tickets/1",
  "/support/tickets/new",
];

const meRoutes = [
  "/",
  "/me",
  "/me/dashboard",
  "/me/attendance",
  "/me/attendance/history",
  "/me/leave",
  "/me/leave/apply",
  "/me/leave/requests",
  "/me/leave/requests/1",
  "/me/wfh",
  "/me/wfh/apply",
  "/me/wfh/requests",
  "/me/wfh/requests/1",
  "/me/payroll",
  "/me/payroll/payslips",
  "/me/payroll/payslips/2",
  "/me/payroll/salary",
  "/me/expenses",
  "/me/expenses/claims",
  "/me/expenses/new",
  "/me/expenses/claims/1",
  "/me/support",
  "/me/support/tickets",
  "/me/support/tickets/new",
  "/me/support/tickets/1",
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const consoleErrors = [];
let entryChecks = 0;
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));

async function login(email, expectedPath) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "Bix@2020");
  await page.click('button[type="submit"]');
  try {
    await page.waitForURL((url) => url.pathname === expectedPath, { timeout: 15000 });
  } catch {
    // The final location is recorded so a failed login is reported with the route checks.
  }
  const actualPath = new URL(page.url()).pathname;
  return actualPath === expectedPath
    ? null
    : { email, expectedPath, actualPath };
}

async function audit(label, routes) {
  const failures = [];
  for (const route of routes) {
    consoleErrors.length = 0;
    let status = 0;
    try {
      const response = await page.goto(`${BASE}${route}`, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      });
      status = response?.status() ?? 0;
      await page.waitForTimeout(500);
      const body = await page.locator("body").innerText();
      const hasError =
        body.includes("Application error") ||
        body.includes("This page could not be found") ||
        body.includes("Unhandled Runtime Error");
      if (status !== 200 || hasError || consoleErrors.length > 0) {
        const slug = route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60);
        await page.screenshot({ path: `${OUT}/${slug}.png`, fullPage: false });
        failures.push({ route, status, hasError, console: [...consoleErrors] });
      }
    } catch (error) {
      failures.push({ route, status, thrown: String(error).slice(0, 300) });
    }
    console.log(`${label} ${status} ${route}`);
  }
  return failures;
}

async function verifyCanonicalRoutes(cases) {
  const failures = [];
  for (const [route, expectedPath] of cases) {
    const response = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    try {
      await page.waitForURL((url) => url.pathname === expectedPath, { timeout: 5000 });
    } catch {
      // Include the settled location below when this route does not canonicalize as expected.
    }
    const actualPath = new URL(page.url()).pathname;
    if (actualPath !== expectedPath) {
      failures.push({
        route,
        expectedPath,
        actualPath,
        status: response?.status(),
        body: (await page.locator("body").innerText()).slice(0, 120),
      });
    }
  }
  return failures;
}

async function verifyEntryRedirectForSignedInUser(role, expectedPath) {
  const failures = [];
  for (const route of ["/", "/welcome"]) {
    entryChecks += 1;
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    const actualPath = new URL(page.url()).pathname;
    if (actualPath !== expectedPath) {
      failures.push({
        route,
        role,
        expectedPath,
        actualPath,
        issue: "Signed-in visitor was not redirected to their workspace",
      });
    }
  }
  return failures;
}

const loginFailures = [];
const entryFailures = [];
for (const route of ["/", "/welcome"]) {
  entryChecks += 1;
  const response = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
  const actualPath = new URL(page.url()).pathname;
  const heading = page.getByRole("heading", { name: "Welcome back" });
  const accountGroup = page.getByRole("group", { name: "Choose an account type" });
  const submitButton = page.locator('form button[type="submit"]');
  if (
    response?.status() !== 200 ||
    actualPath !== "/login" ||
    (await heading.count()) !== 1 ||
    (await accountGroup.count()) !== 1 ||
    (await submitButton.count()) !== 1
  ) {
    entryFailures.push({
      route,
      actualPath,
      issue: "Entry route did not open the direct sign-in page",
    });
  }
}
await page.setViewportSize({ width: 1440, height: 1000 });
const loginFlowFailures = [];
const loginResponse = await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
const accountGroup = page.getByRole("group", { name: "Choose an account type" });
const hrAccount = accountGroup.getByRole("button", { name: /HR Admin Simran Kaur/ });
const employeeAccount = accountGroup.getByRole("button", { name: /Employee Harpreet Singh/ });
if (
  loginResponse?.status() !== 200 ||
  (await hrAccount.count()) !== 1 ||
  (await employeeAccount.count()) !== 1
) {
  loginFlowFailures.push({ route: "/login", issue: "HR/employee account selection is missing" });
} else {
  if ((await hrAccount.getAttribute("aria-pressed")) !== "true") {
    loginFlowFailures.push({ route: "/login", issue: "HR account is not initially selected" });
  }
  await employeeAccount.click();
  if (
    (await page.locator('input[name="email"]').inputValue()) !== "harpreet.singh@freelancersbix.com" ||
    (await employeeAccount.getAttribute("aria-pressed")) !== "true"
  ) {
    loginFlowFailures.push({ route: "/login", issue: "Employee account selection did not update the form" });
  }
  await page.locator('form button[type="submit"]').click();
  try {
    await page.waitForURL((url) => url.pathname === "/me/dashboard", { timeout: 15000 });
  } catch {
    // Include the settled route in the failure below.
  }
  if (new URL(page.url()).pathname !== "/me/dashboard") {
    loginFlowFailures.push({
      route: "/login",
      issue: `Employee sign-in did not open employee workspace: ${page.url()}`,
    });
  }
}
await context.clearCookies();
const hrLoginFailure = await login("simran.kaur@freelancersbix.com", "/dashboard");
if (hrLoginFailure) loginFailures.push(hrLoginFailure);
entryFailures.push(...(await verifyEntryRedirectForSignedInUser("HR admin", "/dashboard")));
const hrFailures = await audit("HR", hrRoutes);
const hrRouteFailures = await verifyCanonicalRoutes([
  ["/attendance/shifts", "/attendance/shifts"],
  ["/leave/requests", "/leave/requests"],
  ["/wfh/requests", "/wfh/requests"],
  ["/payroll/processing", "/payroll/processing"],
  ["/hiring/jobs/new", "/hiring/jobs/new"],
  ["/onboarding/1", "/onboarding"],
  ["/support/tickets/new", "/support/tickets/new"],
  ["/", "/dashboard"],
  ["/welcome", "/dashboard"],
  ["/me/dashboard", "/dashboard"],
]);
const unknownResponse = await page.goto(`${BASE}/not-a-valid-section`, {
  waitUntil: "networkidle",
});
const unknownBody = await page.locator("body").innerText();
const unknownRouteFailures = unknownBody.includes("We couldn't find that page")
  ? []
  : [{ route: "/not-a-valid-section", status: unknownResponse?.status(), unknownBody: unknownBody.slice(0, 120) }];

const formChecks = [];
async function checkForm(route, fieldNames) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  if ((await page.locator("form").count()) === 0) {
    formChecks.push({ route, issue: "No form rendered" });
    return;
  }
  for (const name of fieldNames) {
    if ((await page.locator(`form [name="${name}"]`).count()) === 0) {
      formChecks.push({ route, issue: `Missing form field: ${name}` });
    }
  }
}
await checkForm("/employees/new", ["firstName", "lastName", "email", "jobTitle"]);
await checkForm("/expenses/claims/new", ["title", "category", "expenseDate", "amount", "description"]);
await checkForm("/attendance", ["employeeId", "date", "status", "notes"]);
await checkForm("/attendance/shifts", ["name", "startTime", "endTime", "days", "graceMinutes"]);
await checkForm("/leave/types/new", ["name", "code", "annualQuota"]);
await checkForm("/hiring/jobs/new", ["title", "location", "openings", "postedOn"]);
await checkForm("/hiring/candidates/new", ["jobId", "firstName", "lastName", "email"]);
await checkForm("/hiring/interviews/new", ["candidateId", "interviewerId", "scheduledAt", "type"]);
await checkForm("/support/tickets/new", ["subject", "category", "priority", "description"]);
await checkForm("/payroll/salaries/2", ["baseSalary", "structureId", "effectiveFrom"]);
await checkForm("/payroll/structures/new", ["name", "effectiveFrom", "componentName"]);
for (const href of ["/employees", "/attendance"]) {
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  if ((await page.locator(`#sidebar a[href="${href}"]`).count()) === 0) {
    formChecks.push({ route: "/dashboard", issue: `Missing navigation link: ${href}` });
  }
}

const hrPageFailures = [];
for (const [route, title] of [
  ["/attendance", "Attendance"],
  ["/attendance/records", "Attendance records"],
  ["/attendance/calendar", "Attendance calendar"],
  ["/attendance/shifts", "Shift management"],
  ["/leave", "Leave management"],
  ["/leave/requests", "Leave requests"],
  ["/leave/calendar", "Leave calendar"],
  ["/leave/types", "Leave policies"],
  ["/wfh", "Work from home"],
  ["/wfh/requests", "WFH requests"],
  ["/wfh/calendar", "WFH calendar"],
  ["/hiring", "Hiring & recruiting"],
  ["/hiring/jobs", "Job openings"],
  ["/hiring/candidates", "Candidate pipeline"],
  ["/hiring/interviews", "Interview schedule"],
  ["/payroll/processing", "Process payroll"],
  ["/payroll/review", "Payroll review"],
  ["/payroll/history", "Payroll history"],
  ["/payroll/payslips", "Payslip register"],
  ["/payroll/salaries", "Salary records"],
  ["/payroll/structures", "Salary structures"],
  ["/support/tickets", "Support tickets"],
  ["/support/tickets/new", "Raise a support ticket"],
]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  try {
    const heading = page.locator("h1").first();
    await heading.waitFor({ state: "visible", timeout: 10000 });
    if ((await heading.innerText()).trim() !== title) {
      hrPageFailures.push({ route, expectedTitle: title, actualTitle: (await heading.innerText()).trim() });
    }
  } catch {
    hrPageFailures.push({ route, missingTitle: title });
  }
}

await context.clearCookies();
const employeeLoginFailure = await login("harpreet.singh@freelancersbix.com", "/me/dashboard");
if (employeeLoginFailure) loginFailures.push(employeeLoginFailure);
entryFailures.push(...(await verifyEntryRedirectForSignedInUser("employee", "/me/dashboard")));
const meFailures = await audit("ME", meRoutes);
const meRouteFailures = await verifyCanonicalRoutes([
  ["/me/attendance/history", "/me/attendance"],
  ["/me/leave/requests/1", "/me/leave"],
  ["/me/wfh/requests/1", "/me/wfh"],
  ["/me/payroll/salary", "/me/payroll"],
  ["/me/expenses/claims/1", "/me/expenses"],
  ["/me/support/tickets", "/me/support"],
  ["/", "/me/dashboard"],
  ["/welcome", "/me/dashboard"],
  ["/dashboard", "/me/dashboard"],
]);

const pageFailures = [];
for (const [route, title] of [
  ["/me/attendance", "My attendance"],
  ["/me/leave", "My leave"],
  ["/me/wfh", "Work from home"],
  ["/me/payroll", "My payroll"],
  ["/me/expenses", "My expenses"],
  ["/me/support", "My support tickets"],
  ["/me/leave/apply", "Apply for leave"],
  ["/me/wfh/apply", "Request work from home"],
  ["/me/expenses/new", "Submit an expense"],
  ["/me/support/tickets/new", "How can we help?"],
  ["/me/payroll/payslips/2", "Payslip"],
]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  try {
    const heading = page.locator("h1").first();
    await heading.waitFor({ state: "visible", timeout: 10000 });
    if ((await heading.innerText()).trim() !== title) {
      pageFailures.push({ route, expectedTitle: title, actualTitle: (await heading.innerText()).trim() });
    }
  } catch {
    pageFailures.push({ route, missingTitle: title });
  }
}

await page.goto(`${BASE}/me/support/tickets/1`, { waitUntil: "domcontentloaded" });
await page.locator("h1").first().waitFor({ state: "visible", timeout: 10000 });
if (!(await page.locator("body").innerText()).includes("Conversation")) {
  pageFailures.push({ route: "/me/support/tickets/1", missingContent: "Conversation" });
}

await checkForm("/me/leave/apply", ["leaveTypeId", "startDate", "endDate", "reason"]);
await checkForm("/me/wfh/apply", ["startDate", "endDate", "reason"]);
await checkForm("/me/expenses/new", ["title", "category", "expenseDate", "amount", "description"]);
await checkForm("/me/support/tickets/new", ["subject", "category", "priority", "description"]);

for (const [route, href] of [
  ["/me/dashboard", "/me/attendance"],
  ["/me/dashboard", "/me/leave"],
  ["/me/dashboard", "/me/payroll"],
  ["/me/dashboard", "/me/expenses"],
  ["/me/dashboard", "/me/support"],
]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
  if ((await page.locator(`#sidebar a[href="${href}"]`).count()) === 0) {
    formChecks.push({ route, issue: `Missing navigation link: ${href}` });
  }
}

const ownershipFailures = [];
for (const route of ["/me/payroll/payslips/1", "/me/support/tickets/2"]) {
  await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
  const body = await page.locator("body").innerText();
  if (!body.includes("We couldn't find that page")) {
    ownershipFailures.push({ route, issue: "Foreign record was not hidden" });
  }
}

console.log("\n=== FAILURES ===");
const failures = [
  ...entryFailures,
  ...loginFlowFailures,
  ...loginFailures,
  ...hrFailures,
  ...meFailures,
  ...hrRouteFailures,
  ...meRouteFailures,
  ...unknownRouteFailures,
  ...hrPageFailures,
  ...pageFailures,
  ...formChecks,
  ...ownershipFailures,
];
console.log(JSON.stringify(failures, null, 2));
console.log(`Direct sign-in and signed-in entry routing: ${entryChecks - entryFailures.length}/${entryChecks}`);
console.log(`Account choice → employee workspace: ${loginFlowFailures.length === 0 ? "1/1" : "0/1"}`);
console.log(`\nHR: ${hrRoutes.length - hrFailures.length}/${hrRoutes.length} healthy`);
console.log(`ME: ${meRoutes.length - meFailures.length}/${meRoutes.length} healthy`);
console.log(`Canonical HR and role-guard links: ${10 - hrRouteFailures.length}/10`);
console.log(`Canonical employee and role-guard links: ${9 - meRouteFailures.length}/9`);
console.log(`HR workflow screens: ${23 - hrPageFailures.length}/23`);
console.log(`Employee workflow screens: ${12 - pageFailures.length}/12`);
console.log(`Forms and navigation links: ${22 - formChecks.length}/22`);
console.log(`Owner-only detail pages: ${2 - ownershipFailures.length}/2`);
await browser.close();
if (failures.length) process.exitCode = 1;
