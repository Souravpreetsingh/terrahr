/**
 * FreelancersBix clean setup seed.
 *
 * Usage: node --env-file=.env.local scripts/seed.mjs
 *
 * This creates the real organisation structure only:
 *   - the seven service lines from freelancersbix.com plus People & Operations
 *   - generic shifts, leave policies and salary structures
 *   - one administrator account
 *
 * No sample employees, candidates, attendance, payroll, expenses or tickets are
 * inserted. Add the real team through the app after this runs.
 */
import { neon } from "@neondatabase/serverless";
import { scryptSync, randomBytes } from "node:crypto";

const sql = neon(process.env.DATABASE_URL);

/* ----------------------------- helpers ----------------------------- */

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function insert(table, columns, rows) {
  if (!rows.length) return;
  const chunks = [];
  for (let i = 0; i < rows.length; i += 200) chunks.push(rows.slice(i, i + 200));
  for (const chunk of chunks) {
    const params = [];
    const tuples = chunk.map((row) => {
      const placeholders = columns.map((col, idx) => {
        params.push(row[idx] ?? null);
        return `$${params.length}`;
      });
      return `(${placeholders.join(",")})`;
    });
    await sql.query(
      `INSERT INTO ${table} (${columns.join(",")}) VALUES ${tuples.join(",")}`,
      params,
    );
  }
}

/* ----------------------------- configuration ---------------------- */

const departments = [
  [1, "Foreign Accounting", "Bookkeeping, reconciliations, payables, receivables and monthly reports for clients outside India.", "#4a7c59"],
  [2, "Business Research", "Market, competitor and feasibility research that answers a specific business question.", "#8a6f47"],
  [3, "Startup Support", "Business models, plans, pitch decks and market-entry research for new businesses.", "#3f6f5f"],
  [4, "Data & Analysis", "Data collection, cleaning, Excel models, surveys and statistical analysis.", "#6d5a7a"],
  [5, "Writing & Editing", "Website copy, articles, reports, technical writing and careful editing.", "#8a5e4b"],
  [6, "Academic Research", "Literature reviews, proposals, analysis, referencing and thesis guidance.", "#6b7f4e"],
  [7, "Admin & Digital", "Virtual assistance, data entry, formatting, spreadsheets and lead research.", "#9a7b4f"],
  [8, "People & Operations", "Hiring, people care and the operations that keep the team running.", "#2f5d46"],
];

const shifts = [
  [1, "General", "09:00", "18:00", 15, "Mon – Fri", "#4a7c59", "Remote — India"],
  [2, "Early", "07:00", "16:00", 10, "Mon – Fri", "#8a6f47", "Remote — India"],
  [3, "Late", "13:00", "22:00", 15, "Mon – Fri", "#3f6f5f", "Remote — India"],
  [4, "Client Cover", "22:00", "07:00", 20, "Mon – Sun", "#6d5a7a", "Remote — India"],
];

const leaveTypes = [
  [1, "Annual Leave", "ANNUAL", 18, true, true, true, "#4a7c59", "Planned time away to rest and recharge."],
  [2, "Sick Leave", "SICK", 10, true, false, false, "#8a6f47", "Short-notice leave for illness and recovery."],
  [3, "Casual Leave", "CASUAL", 8, true, false, true, "#3f6f5f", "Personal errands and life admin."],
  [4, "Parental Leave", "PARENTAL", 90, true, false, true, "#6d5a7a", "Caring for a new child, with flexibility."],
  [5, "Unpaid Leave", "UNPAID", 0, false, false, true, "#8a5e4b", "Longer leave without pay, by agreement."],
];

const salaryStructures = [
  [1, "Delivery — Full Time", "Core structure for full-time delivery roles.", "2024-04-01"],
  [2, "Senior Specialist", "Enhanced structure for senior specialists and leads.", "2024-04-01"],
  [3, "Leadership", "Structure for people leaders and directors.", "2024-04-01"],
  [4, "Contract Retainer", "Monthly retainer for contract team members.", "2025-01-01"],
];

const payout = {
  1: { comps: [["Basic", "earning", "percent", 50], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 30], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1250]] },
  2: { comps: [["Basic", "earning", "percent", 55], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 25], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1500]] },
  3: { comps: [["Basic", "earning", "percent", 60], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 20], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1800]] },
  4: { comps: [["Retainer", "earning", "percent", 100], ["Tax Deducted at Source", "deduction", "percent", 10]] },
};
const salaryComponents = [];
for (const [structureId, structure] of Object.entries(payout)) {
  for (const [name, type, calcType, amount] of structure.comps) {
    salaryComponents.push([Number(structureId), name, type, calcType, amount, type === "earning"]);
  }
}

/* ----------------------------- administrator ---------------------- */

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Fbx@2026!";
const admin = {
  id: 1,
  code: "FBX-001",
  firstName: "FreelancersBix",
  lastName: "Admin",
  email: "info@freelancersbix.com",
  phone: "+91 98159 22206",
  jobTitle: "Workspace Administrator",
  departmentId: 8,
  joinedOn: "2020-01-01",
  location: "Remote, IN",
  bio: "Administrator account for the FreelancersBix people workspace.",
  avatarColor: "#2f5d46",
};

const currentYear = Number(todayISO().slice(0, 4));

/* ----------------------------- insert ------------------------------ */

console.log("Resetting to a clean FreelancersBix workspace…");
await sql`SELECT 1`;

await insert("departments", ["id", "name", "description", "color"], departments);
await insert("shifts", ["id", "name", "start_time", "end_time", "grace_minutes", "days", "color", "location"], shifts);
await insert("leave_types", ["id", "name", "code", "annual_quota", "paid", "carry_forward", "requires_approval", "color", "description"], leaveTypes);
await insert("salary_structures", ["id", "name", "description", "effective_from"], salaryStructures);
await insert("salary_components", ["structure_id", "name", "type", "calc_type", "amount", "taxable"], salaryComponents);

await insert(
  "employees",
  ["id", "code", "first_name", "last_name", "email", "phone", "job_title", "department_id", "manager_id", "employment_type", "status", "joined_on", "date_of_birth", "location", "work_mode", "bio", "avatar_color", "role"],
  [[
    admin.id, admin.code, admin.firstName, admin.lastName, admin.email, admin.phone,
    admin.jobTitle, admin.departmentId, null, "full_time", "active", admin.joinedOn,
    null, admin.location, "remote", admin.bio, admin.avatarColor, "hr_admin",
  ]],
);

await insert("users", ["employee_id", "email", "password_hash"], [[
  admin.id, admin.email, hashPassword(ADMIN_PASSWORD),
]]);

await insert("shift_assignments", ["employee_id", "shift_id", "effective_from"], [[admin.id, 1, admin.joinedOn]]);
await sql`UPDATE shifts s SET assigned_count = (SELECT count(*) FROM shift_assignments a WHERE a.shift_id = s.id)`;

await insert(
  "leave_balances",
  ["employee_id", "leave_type_id", "year", "allocated", "used", "pending"],
  leaveTypes.map((leaveType) => [
    admin.id,
    leaveType[0],
    currentYear,
    leaveType[3] === 0 ? 12 : leaveType[3],
    0,
    0,
  ]),
);

await sql`
  INSERT INTO activities (employee_id, type, message)
  VALUES (${admin.id}, 'info', 'Clean FreelancersBix workspace created. Add your team to get started.')
`;

/* ----------------------------- sequences --------------------------- */

const tables = [
  "departments", "employees", "users", "shifts", "shift_assignments", "attendance",
  "leave_types", "leave_balances", "leave_requests", "wfh_requests", "salary_structures",
  "salary_components", "employee_salaries", "payroll_runs", "payslips", "job_openings",
  "candidates", "interviews", "onboarding", "expense_claims", "support_tickets",
  "ticket_messages", "activities",
];
for (const table of tables) {
  await sql.query(
    `SELECT setval(pg_get_serial_sequence('${table}','id'), COALESCE((SELECT MAX(id) FROM ${table}), 1))`,
  );
}

console.log("✓ Clean FreelancersBix workspace ready");
console.log(`  Departments: ${departments.length}`);
console.log(`  Employees: 1 administrator`);
console.log(`  Login: ${admin.email} / ${ADMIN_PASSWORD}`);
console.log("  No sample employees, attendance, payroll, hiring, expenses or tickets were inserted.");
