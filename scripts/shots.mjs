import { chromium } from "playwright";

const base = "http://localhost:3000";
const shots = "shots";
import { mkdirSync } from "node:fs";
mkdirSync(shots, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));

async function snap(name, path, fullPage = true) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage });
  console.log(`shot ${name} -> ${page.url()}`);
}

await snap("login", "/login");

// Login as HR
await page.fill('input[name="email"]', "simran.kaur@freelancersbix.com");
await page.fill('input[name="password"]', "Bix@2020");
await page.click('button[type="submit"]');
await page.waitForURL("**/dashboard", { timeout: 20000 });
await page.waitForTimeout(800);
await page.screenshot({ path: `${shots}/hr-dashboard.png`, fullPage: true });
console.log("shot hr-dashboard ->", page.url());

await snap("employees", "/employees");
await snap("employee-profile", "/employees/1");
await snap("add-employee", "/employees/new");

// Employee login
await context.clearCookies();
await page.goto(`${base}/login`, { waitUntil: "networkidle" });
await page.fill('input[name="email"]', "harpreet.singh@freelancersbix.com");
await page.fill('input[name="password"]', "Bix@2020");
await page.click('button[type="submit"]');
await page.waitForTimeout(2500);
await page.screenshot({ path: `${shots}/employee-home.png`, fullPage: true });
console.log("shot employee-home ->", page.url());

console.log("CONSOLE ERRORS:", JSON.stringify(errors, null, 2));
await browser.close();
