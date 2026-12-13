import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
const base = "http://localhost:3000";

await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.fill('input[name="email"]', "harpreet.singh@freelancersbix.com");
await page.fill('input[name="password"]', "Bix@2020");
await page.click('button[type="submit"]');
await page.waitForURL("**/me/dashboard", { timeout: 30000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: "shots/me-dashboard.png", fullPage: true });
console.log("me:", page.url());
console.log("ERRORS", JSON.stringify(errors, null, 2));
await browser.close();
