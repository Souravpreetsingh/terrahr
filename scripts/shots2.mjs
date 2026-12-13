import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

mkdirSync("shots", { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

const base = "http://localhost:3000";

async function login(email) {
  await page.goto(`${base}/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "Bix@2020");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(2200);
}

await login("harpreet.singh@freelancersbix.com");
await page.goto(`${base}/me/dashboard`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
await page.screenshot({ path: "shots/me-dashboard.png", fullPage: true });
console.log("me:", page.url());

await context.clearCookies();
await login("simran.kaur@freelancersbix.com");
await page.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
await page.screenshot({ path: "shots/hr-dashboard-2.png", fullPage: true });
await page.goto(`${base}/employees/1/edit`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.screenshot({ path: "shots/edit-employee.png", fullPage: true });
console.log("hr:", page.url());
console.log("ERRORS", JSON.stringify(errors, null, 2));
await browser.close();
