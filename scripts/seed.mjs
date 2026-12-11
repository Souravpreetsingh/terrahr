/**
 * TerraHR seed script.
 * Usage: node --env-file=.env.local scripts/seed.mjs
 */
import { neon } from "@neondatabase/serverless";
import { scryptSync, randomBytes } from "node:crypto";

const sql = neon(process.env.DATABASE_URL);

/* ----------------------------- helpers ----------------------------- */

let seed = 20261208;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const ri = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

const TZ = "Asia/Kolkata";
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function dow(dateStr) {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}
function isWeekend(dateStr) {
  const d = dow(dateStr);
  return d === 0 || d === 6;
}
function ts(dateStr, hhmm) {
  return new Date(`${dateStr}T${hhmm}:00+05:30`);
}
function dateOnly(dateStr) {
  return dateStr;
}
function startOfMonth(offset) {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 10);
}
function monthLabel(dateStr) {
  return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
function nextWeekday(from, n = 3) {
  let d = from;
  let count = 0;
  while (count < n) {
    d = addDays(d, 1);
    if (!isWeekend(d)) count++;
  }
  return d;
}
function prevWeekday(from, n = 3) {
  let d = from;
  let count = 0;
  while (count < n) {
    d = addDays(d, -1);
    if (!isWeekend(d)) count++;
  }
  return d;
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

/* ----------------------------- password ---------------------------- */

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
const DEMO_PASSWORD = "Terra@1234";

/* ----------------------------- data -------------------------------- */

const departments = [
  [1, "Product Engineering", "Builds the product our customers rely on.", "#4a7c59"],
  [2, "Design & Brand", "Craft, research and the Terra voice.", "#705c30"],
  [3, "People & Culture", "Hiring, care and workplace operations.", "#3f6f5f"],
  [4, "Finance & Ops", "Payroll, finance and office operations.", "#8a5e4b"],
  [5, "Sales & Marketing", "Tells the world about TerraHR.", "#5d6b3f"],
];

const C = {
  green: "#4a7c59",
  moss: "#5d6b3f",
  amber: "#8a6f47",
  teal: "#3f6f5f",
  clay: "#8a5e4b",
  plum: "#6d5a7a",
  olive: "#6b7f4e",
  sand: "#9a7b4f",
  forest: "#2f5d46",
  rust: "#7a5c52",
};

// id, code, first, last, email, phone, jobTitle, dept, manager, type, status, joined, dob, location, mode, bio, color, role
const employeeRows = [
  [1, "THR-001", "Elena", "Vance", "elena.vance@terrahr.io", "+91 98450 11001", "Director, People & Culture", 3, null, "full_time", "active", "2022-03-14", "1986-04-22", "Bengaluru, IN", "hybrid", "Builds calm, people-first workplaces. Keeps the Terra roots warm.", C.green, "hr_admin"],
  [2, "THR-002", "Marcus", "Chen", "marcus.chen@terrahr.io", "+91 98450 11002", "Senior Backend Engineer", 1, 4, "full_time", "active", "2024-10-17", "1992-09-08", "Bengaluru, IN", "hybrid", "Distributed systems, tea rituals and a growing plant collection.", C.teal, "employee"],
  [3, "THR-003", "Priya", "Nair", "priya.nair@terrahr.io", "+91 98450 11003", "Product Designer", 2, 3, "full_time", "active", "2022-06-01", "1994-01-30", "Bengaluru, IN", "remote", "Designs calm interfaces and keeps a sketchbook always open.", C.amber, "employee"],
  [4, "THR-004", "Liam", "Patel", "liam.patel@terrahr.io", "+91 98450 11004", "Engineering Manager", 1, 1, "full_time", "active", "2021-11-08", "1988-12-11", "Bengaluru, IN", "hybrid", "Coaches teams, cycles long distances on weekends.", C.forest, "employee"],
  [5, "THR-005", "Sofia", "Rodriguez", "sofia.rodriguez@terrahr.io", "+91 98450 11005", "People Operations Partner", 3, 1, "full_time", "active", "2023-01-23", "1990-07-16", "Bengaluru, IN", "hybrid", "Makes onboarding feel like coming home.", C.clay, "employee"],
  [6, "THR-006", "Maya", "Lin", "maya.lin@terrahr.io", "+91 98450 11006", "Data Analyst", 1, 4, "full_time", "active", "2023-04-10", "1996-03-05", "Bengaluru, IN", "hybrid", "Turns people data into gentle, useful stories.", C.plum, "employee"],
  [7, "THR-007", "Lucas", "Weber", "lucas.weber@terrahr.io", "+91 98450 11007", "Product Manager", 1, 4, "full_time", "active", "2022-09-19", "1991-11-27", "Bengaluru, IN", "hybrid", "Roadmaps with room to breathe.", C.sand, "employee"],
  [8, "THR-008", "Hana", "Sato", "hana.sato@terrahr.io", "+91 98450 11008", "Brand Designer", 2, 3, "full_time", "active", "2023-07-03", "1995-06-19", "Bengaluru, IN", "remote", "Calligraphy, brand systems and slow mornings.", C.olive, "employee"],
  [9, "THR-009", "Amara", "Okafor", "amara.okafor@terrahr.io", "+91 98450 11009", "Talent Acquisition Lead", 3, 1, "full_time", "active", "2022-05-16", "1989-08-02", "Bengaluru, IN", "hybrid", "Finds people who make work feel human.", C.rust, "employee"],
  [10, "THR-010", "Arjun", "Mehta", "arjun.mehta@terrahr.io", "+91 98450 11010", "Frontend Engineer", 1, 4, "full_time", "active", "2023-02-27", "1997-02-14", "Bengaluru, IN", "hybrid", "Component systems and filter coffee.", C.green, "employee"],
  [11, "THR-011", "Neha", "Kapoor", "neha.kapoor@terrahr.io", "+91 98450 11011", "HR Operations Specialist", 3, 1, "full_time", "active", "2024-04-08", "1993-10-23", "Bengaluru, IN", "onsite", "Keeps every HR process gentle and precise.", C.amber, "employee"],
  [12, "THR-012", "Rohan", "Iyer", "rohan.iyer@terrahr.io", "+91 98450 11012", "DevOps Engineer", 1, 4, "full_time", "active", "2022-12-05", "1990-05-09", "Bengaluru, IN", "remote", "Automates everything, surfboards when possible.", C.teal, "employee"],
  [13, "THR-013", "Ishaan", "Verma", "ishaan.verma@terrahr.io", "+91 98450 11013", "QA Engineer", 1, 4, "full_time", "active", "2024-01-15", "1998-04-01", "Bengaluru, IN", "hybrid", "Breaks software kindly, then helps fix it.", C.plum, "employee"],
  [14, "THR-014", "Ananya", "Rao", "ananya.rao@terrahr.io", "+91 98450 11014", "Content Strategist", 2, 3, "full_time", "active", "2023-08-21", "1994-12-30", "Bengaluru, IN", "remote", "Words that sound like a warm room.", C.olive, "employee"],
  [15, "THR-015", "Kabir", "Singh", "kabir.singh@terrahr.io", "+91 98450 11015", "Finance Manager", 4, 1, "full_time", "active", "2022-02-14", "1987-01-19", "Bengaluru, IN", "onsite", "Numbers with narrative and a tidy ledger.", C.clay, "employee"],
  [16, "THR-016", "Meera", "Joshi", "meera.joshi@terrahr.io", "+91 98450 11016", "Payroll Analyst", 4, 15, "full_time", "active", "2023-05-29", "1995-09-12", "Bengaluru, IN", "hybrid", "Payroll that people can actually understand.", C.sand, "employee"],
  [17, "THR-017", "Dev", "Malhotra", "dev.malhotra@terrahr.io", "+91 98450 11017", "Account Executive", 5, 18, "full_time", "active", "2024-03-04", "1993-03-25", "Mumbai, IN", "hybrid", "Listens first, sells second.", C.forest, "employee"],
  [18, "THR-018", "Tanya", "Bhatt", "tanya.bhatt@terrahr.io", "+91 98450 11018", "Marketing Manager", 5, 1, "full_time", "active", "2022-07-11", "1990-11-08", "Mumbai, IN", "hybrid", "Grows gardens of demand, patiently.", C.rust, "employee"],
  [19, "THR-019", "Aditya", "Kulkarni", "aditya.kulkarni@terrahr.io", "+91 98450 11019", "Solutions Architect", 1, 4, "full_time", "active", "2021-09-06", "1986-08-17", "Pune, IN", "remote", "Architecture with fewer moving parts.", C.green, "employee"],
  [20, "THR-020", "Zara", "Sheikh", "zara.sheikh@terrahr.io", "+91 98450 11020", "UX Researcher", 2, 1, "full_time", "active", "2024-06-17", "1996-07-07", "Bengaluru, IN", "hybrid", "Asks the second question too.", C.plum, "employee"],
  [21, "THR-021", "Nikhil", "Desai", "nikhil.desai@terrahr.io", "+91 98450 11021", "Backend Engineer", 1, 4, "full_time", "probation", "2024-08-12", "1997-05-26", "Bengaluru, IN", "hybrid", "Learning out loud and shipping daily.", C.teal, "employee"],
  [22, "THR-022", "Simran", "Kaur", "simran.kaur@terrahr.io", "+91 98450 11022", "Office Manager", 4, 15, "full_time", "active", "2022-10-03", "1992-02-03", "Bengaluru, IN", "onsite", "The studio feels calm because Simran planned it.", C.amber, "employee"],
  [23, "THR-023", "Aravind", "Menon", "aravind.menon@terrahr.io", "+91 98450 11023", "Sales Development Rep", 5, 18, "contract", "probation", "2024-11-04", "1999-01-15", "Kochi, IN", "remote", "Curious about every customer conversation.", C.olive, "employee"],
  [24, "THR-024", "Chloe", "Fernandes", "chloe.fernandes@terrahr.io", "+91 98450 11024", "Support Specialist", 3, 1, "full_time", "active", "2023-11-20", "1995-10-10", "Bengaluru, IN", "hybrid", "Answers with warmth and follows through.", C.clay, "employee"],
  [25, "THR-025", "Daniel", "Roy", "daniel.roy@terrahr.io", "+91 98450 11025", "Mobile Engineer", 1, 4, "full_time", "probation", addDays(today, 6), "1998-09-21", "Bengaluru, IN", "hybrid", "Joining soon. Loves small screens and big walks.", C.forest, "employee"],
];

const shifts = [
  [1, "General", "09:00", "18:00", 15, "Mon – Fri", C.green, "Bengaluru Studio"],
  [2, "Early", "07:00", "16:00", 10, "Mon – Fri", C.amber, "Bengaluru Studio"],
  [3, "Late", "13:00", "22:00", 15, "Mon – Fri", C.teal, "Remote"],
  [4, "Night Support", "22:00", "07:00", 20, "Mon – Sun", C.plum, "Remote"],
];

const leaveTypes = [
  [1, "Annual Leave", "ANNUAL", 18, true, true, true, C.green, "Planned time away to rest and recharge."],
  [2, "Sick Leave", "SICK", 10, true, false, false, C.amber, "Short-notice leave for illness and recovery."],
  [3, "Casual Leave", "CASUAL", 8, true, false, true, C.teal, "Personal errands and life admin."],
  [4, "Parental Leave", "PARENTAL", 90, true, false, true, C.plum, "Caring for a new child, with flexibility."],
  [5, "Unpaid Leave", "UNPAID", 0, false, false, true, C.clay, "Longer leave without pay, by agreement."],
];

const salaryStructures = [
  [1, "Standard — Full Time", "Core structure for most full-time roles.", "2024-04-01"],
  [2, "Senior — Full Time", "Enhanced structure for senior individual contributors.", "2024-04-01"],
  [3, "Leadership", "Structure for people leaders and directors.", "2024-04-01"],
  [4, "Contract Retainer", "Monthly retainer for contract team members.", "2025-01-01"],
];

const payout = {
  1: { name: "Standard — Full Time", comps: [["Basic", "earning", "percent", 50], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 30], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1250]] },
  2: { name: "Senior — Full Time", comps: [["Basic", "earning", "percent", 55], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 25], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1500]] },
  3: { name: "Leadership", comps: [["Basic", "earning", "percent", 60], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 20], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1800]] },
  4: { name: "Contract Retainer", comps: [["Retainer", "earning", "percent", 100], ["Tax Deducted at Source", "deduction", "percent", 10]] },
};
const salaryComponents = [];
for (const [id, s] of Object.entries(payout)) {
  let compId = 1;
  for (const [name, type, calcType, amount] of s.comps) {
    salaryComponents.push([Number(id), name, type, calcType, amount, type === "earning"]);
  }
}

const monthlySalary = {
  1: 190000, 2: 165000, 3: 120000, 4: 210000, 5: 135000, 6: 110000, 7: 175000,
  8: 95000, 9: 140000, 10: 125000, 11: 85000, 12: 150000, 13: 90000, 14: 80000,
  15: 160000, 16: 95000, 17: 105000, 18: 145000, 19: 185000, 20: 100000, 21: 130000,
  22: 70000, 23: 65000, 24: 75000, 25: 140000,
};
function structureFor(id) {
  const salary = monthlySalary[id];
  if (id === 23) return 4;
  if (salary >= 175000) return 3;
  if (salary >= 120000) return 2;
  return 1;
}
const employeeSalaries = employeeRows.map((e, i) => [
  e[0],
  structureFor(e[0]),
  monthlySalary[e[0]],
  e[11] < "2024-01-01" ? "2024-04-01" : addDays(e[11], 0),
]);

/* ----------------------------- insert base ------------------------- */

console.log("Seeding TerraHR…");
await sql`SELECT 1`;

await insert("departments", ["id", "name", "description", "color"], departments);

const employeeCols = [
  "id", "code", "first_name", "last_name", "email", "phone", "job_title",
  "department_id", "manager_id", "employment_type", "status", "joined_on",
  "date_of_birth", "location", "work_mode", "bio", "avatar_color", "role",
];
await insert("employees", employeeCols, employeeRows);

const passwordHash = hashPassword(DEMO_PASSWORD);
const userRows = employeeRows.map((e) => [e[0], e[4], passwordHash]);
await insert("users", ["employee_id", "email", "password_hash"], userRows);

await insert("shifts", ["id", "name", "start_time", "end_time", "grace_minutes", "days", "color", "location"], shifts);
await insert("shift_assignments", ["employee_id", "shift_id", "effective_from"], [
  [1, 1, "2025-01-01"], [2, 1, "2025-01-01"], [3, 3, "2025-01-01"], [4, 1, "2025-01-01"],
  [5, 1, "2025-01-01"], [6, 1, "2025-01-01"], [7, 2, "2025-01-01"], [8, 3, "2025-01-01"],
  [9, 1, "2025-01-01"], [10, 1, "2025-01-01"], [11, 1, "2025-01-01"], [12, 3, "2025-01-01"],
  [13, 1, "2025-01-01"], [14, 3, "2025-01-01"], [15, 1, "2025-01-01"], [16, 1, "2025-01-01"],
  [17, 1, "2025-01-01"], [18, 1, "2025-01-01"], [19, 3, "2025-01-01"], [20, 1, "2025-01-01"],
  [21, 1, "2025-01-01"], [22, 1, "2025-01-01"], [23, 3, "2025-01-01"], [24, 4, "2025-01-01"],
]);
await sql`UPDATE shifts s SET assigned_count = (SELECT count(*) FROM shift_assignments a WHERE a.shift_id = s.id)`;

await insert("leave_types", ["id", "name", "code", "annual_quota", "paid", "carry_forward", "requires_approval", "color", "description"], leaveTypes);

/* leaves */
const leaveRows = [];
let leaveId = 1;
const pendingLeavePeople = [
  [2, 1, 3, "Family trip to Coorg — flights already booked."],
  [3, 2, 1, "Down with a fever, resting at home."],
  [5, 3, 2, "Apartment move and paperwork."],
  [6, 1, 5, "Annual break before the analytics sprint."],
  [8, 3, 1, "Personal errand at the consulate."],
  [10, 2, 2, "Recovering from a viral infection."],
  [11, 1, 4, "Sibling's wedding in Jaipur."],
  [12, 3, 1, "Home maintenance visit."],
  [14, 1, 3, "Short writing retreat."],
  [17, 2, 2, "Medical check-up and recovery."],
  [20, 1, 6, "Family holiday, planned in advance."],
  [21, 3, 1, "Cousin's engagement."],
];
pendingLeavePeople.forEach(([emp, type, days, reason], i) => {
  const start = nextWeekday(today, ri(3, 18));
  leaveRows.push([
    leaveId++, emp, type, start, addDays(start, days - 1), days, reason,
    "pending", null, null, null, ts(prevWeekday(today, ri(0, 6)), `1${ri(0, 8)}:${pick(["05", "18", "32", "47"])}`),
  ]);
});
const approved = [
  [4, 1, prevWeekday(today, 12), 3, "Short break after the release."],
  [7, 3, prevWeekday(today, 8), 1, "Personal day."],
  [9, 1, nextWeekday(today, 24), 4, "Family wedding."],
  [13, 2, prevWeekday(today, 5), 2, "Recovery after dental surgery."],
  [18, 1, nextWeekday(today, 30), 5, "Annual leave."],
];
approved.forEach(([emp, type, start, days, reason]) => {
  leaveRows.push([leaveId++, emp, type, start, addDays(start, days - 1), days, reason, "approved", 1, ts(prevWeekday(today, ri(1, 4)), "11:20"), "Approved — enjoy the time away.", ts(prevWeekday(today, ri(5, 8)), "10:05")]);
});
const rejected = [
  [6, 1, addDays(today, 9), 8, "Extended trip during payroll close."],
  [16, 3, addDays(today, 4), 2, "Coverage unavailable that week."],
];
rejected.forEach(([emp, type, start, days, reason]) => {
  leaveRows.push([leaveId++, emp, type, start, addDays(start, days - 1), days, reason, "rejected", 1, ts(prevWeekday(today, ri(1, 3)), "16:45"), "Dates clash with payroll close. Happy to reconsider alternate dates.", ts(prevWeekday(today, ri(4, 6)), "09:45")]);
});
await insert(
  "leave_requests",
  ["id", "employee_id", "leave_type_id", "start_date", "end_date", "days", "reason", "status", "approver_id", "decided_at", "decision_note", "created_at"],
  leaveRows,
);

/* leave balances */
const balanceRows = [];
for (const e of employeeRows) {
  for (const lt of leaveTypes) {
    const empId = e[0];
    const typeId = lt[0];
    const quota = lt[3];
    const allocated = typeId === 5 ? 12 : quota;
    const pending = leaveRows.filter((r) => r[1] === empId && r[2] === typeId && r[7] === "pending").reduce((s, r) => s + r[5], 0);
    const used = leaveRows.filter((r) => r[1] === empId && r[2] === typeId && r[7] === "approved").reduce((s, r) => s + r[5], 0) + (typeId === 1 ? ri(0, 5) : typeId === 2 ? ri(0, 2) : 0);
    balanceRows.push([empId, typeId, 2026, allocated, Math.min(used, allocated || 12), pending]);
  }
}
await insert("leave_balances", ["employee_id", "leave_type_id", "year", "allocated", "used", "pending"], balanceRows);

/* wfh */
const wfhRows = [];
let wfhId = 1;
const pendingWfh = [
  [2, 2, "Deep-work sprint on the new billing service."],
  [5, 1, "Landlord visit in the afternoon."],
  [10, 3, "No commute during the monsoon alert."],
  [12, 2, "Home internet upgrade scheduled."],
  [14, 1, "Focused writing day."],
  [20, 2, "User interviews run better from a quiet room."],
  [24, 1, "Evening support rota, working from home."],
];
pendingWfh.forEach(([emp, days, reason]) => {
  const start = nextWeekday(today, ri(2, 12));
  wfhRows.push([wfhId++, emp, start, addDays(start, days - 1), days, reason, "pending", null, null, null, ts(prevWeekday(today, ri(0, 5)), "09:30")]);
});
const approvedWfh = [
  [3, 3, "Remote design week.", prevWeekday(today, 2)],
  [8, 2, "Brand workshop prep.", nextWeekday(today, 4)],
  [11, 1, "Society maintenance work.", prevWeekday(today, 1)],
];
approvedWfh.forEach(([emp, days, reason, start]) => {
  wfhRows.push([wfhId++, emp, start, addDays(start, days - 1), days, reason, "approved", 1, ts(prevWeekday(today, 2), "10:00"), null, ts(prevWeekday(today, 3), "09:20")]);
});
await insert("wfh_requests", ["id", "employee_id", "start_date", "end_date", "days", "reason", "status", "approver_id", "decided_at", "decision_note", "created_at"], wfhRows);

/* payroll */
const runs = [
  [1, startOfMonth(-3), "September 2026 Payroll", "paid", "2026-09-28", 1, 1],
  [2, startOfMonth(-2), "October 2026 Payroll", "paid", "2026-10-28", 1, 1],
  [3, startOfMonth(-1), "November 2026 Payroll", "in_review", "2026-11-27", 1, null],
  [4, startOfMonth(0), "December 2026 Payroll", "draft", null, null, null],
];
await insert("payroll_runs", ["id", "month", "name", "status", "run_date", "processed_by_id", "approved_by_id"], runs);

await insert("salary_structures", ["id", "name", "description", "effective_from"], salaryStructures);
await insert("salary_components", ["structure_id", "name", "type", "calc_type", "amount", "taxable"], salaryComponents);
await insert("employee_salaries", ["employee_id", "structure_id", "base_salary", "effective_from"], employeeSalaries);

function computePayslip(empId, baseSalary) {
  const structureId = structureFor(empId);
  const comps = payout[structureId].comps;
  let gross = 0;
  let deductions = 0;
  const breakdown = [];
  for (const [name, type, calcType, amount] of comps) {
    const value = calcType === "percent" ? Math.round((baseSalary * amount) / 100) : amount;
    breakdown.push({ name, type, amount: value });
    if (type === "earning") gross += value;
    else deductions += value;
  }
  return { gross, deductions, net: gross - deductions, breakdown };
}

const payslipRows = [];
let payslipId = 1;
for (const run of [1, 2, 3]) {
  for (const e of employeeRows) {
    const empId = e[0];
    const base = monthlySalary[empId];
    const p = computePayslip(empId, base);
    const paid = run < 3;
    payslipRows.push([
      payslipId++, run, empId, base, p.gross, p.deductions, p.net, JSON.stringify(p.breakdown),
      paid ? "paid" : "generated", paid ? runs[run - 1][4] : null,
    ]);
  }
}
await insert("payslips", ["id", "run_id", "employee_id", "base_salary", "gross", "deductions", "net", "breakdown", "status", "paid_on"], payslipRows);

for (const run of [1, 2, 3]) {
  const r = payslipRows.filter((p) => p[1] === run);
  const gross = r.reduce((s, p) => s + p[4], 0);
  const deductions = r.reduce((s, p) => s + p[5], 0);
  const net = r.reduce((s, p) => s + p[6], 0);
  await sql`UPDATE payroll_runs SET employee_count = ${r.length}, total_gross = ${gross}, total_deductions = ${deductions}, total_net = ${net}, approved_at = ${run < 3 ? ts(runs[run - 1][4], "17:30") : null} WHERE id = ${run}`;
}
await sql`UPDATE payroll_runs SET approved_by_id = 1 WHERE id IN (1,2)`;

/* attendance */
const attendanceRows = [];
const todayStatus = {
  1: ["present", "09:02", "18:34"], 2: ["present", "08:56", null], 3: ["wfh", "09:10", null],
  4: ["present", "08:48", "18:12"], 5: ["present", "09:05", "18:20"], 6: ["late", "09:47", "18:40"],
  7: ["on_leave", null, null], 8: ["present", "09:12", "18:05"], 9: ["present", "08:59", "18:30"],
  10: ["present", "09:03", "18:15"], 11: ["present", "08:52", "18:02"], 12: ["wfh", "09:18", null],
  13: ["absent", null, null], 14: ["present", "09:08", "17:58"], 15: ["present", "08:45", "18:25"],
  16: ["present", "09:00", "18:10"], 17: ["present", "09:22", "19:02"], 18: ["on_leave", null, null],
  19: ["present", "08:40", "18:00"], 20: ["present", "09:15", "18:22"], 21: ["present", "08:57", "18:08"],
  22: ["present", "08:50", "18:05"], 23: ["present", "09:30", "18:35"], 24: ["present", "12:00", "21:05"],
};

for (let offset = -34; offset <= 0; offset++) {
  const d = addDays(today, offset);
  if (isWeekend(d)) continue;
  for (const e of employeeRows) {
    const empId = e[0];
    if (e[11] > d) continue;
    if (empId === 25 && offset < 0) continue;
    let status, inTime = null, outTime = null;
    if (offset === 0) {
      const t = todayStatus[empId] || ["present", "09:00", "18:00"];
      [status, inTime, outTime] = t;
    } else {
      const r = rand();
      if (r < 0.86) status = "present";
      else if (r < 0.91) status = "late";
      else if (r < 0.94) status = "wfh";
      else if (r < 0.97) status = "absent";
      else status = "on_leave";
      if (["present", "late", "wfh", "half_day"].includes(status)) {
        const mins = status === "late" ? ri(46, 70) : ri(-20, 25);
        const h = 9 + Math.floor((mins + 60) / 60) - 1;
        const m = ((mins % 60) + 60) % 60;
        const base = new Date(`${d}T09:00:00+05:30`);
        base.setMinutes(base.getMinutes() + mins);
        inTime = `${String(base.getHours()).padStart(2, "0")}:${String(base.getMinutes()).padStart(2, "0")}`;
        if (status === "half_day") outTime = "13:30";
        else {
          const out = new Date(base);
          out.setHours(18, ri(0, 45), 0, 0);
          outTime = `${String(out.getHours()).padStart(2, "0")}:${String(out.getMinutes()).padStart(2, "0")}`;
        }
      }
    }
    let minutes = 0;
    if (inTime && outTime) {
      const [ih, im] = inTime.split(":").map(Number);
      const [oh, om] = outTime.split(":").map(Number);
      minutes = Math.max(0, oh * 60 + om - (ih * 60 + im));
    } else if (inTime && offset === 0 && !outTime) {
      const [ih, im] = inTime.split(":").map(Number);
      const now = new Date();
      const ist = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
      minutes = Math.max(0, ist.getHours() * 60 + ist.getMinutes() - (ih * 60 + im));
    }
    attendanceRows.push([
      empId, dateOnly(d),
      inTime ? ts(d, inTime) : null,
      outTime ? ts(d, outTime) : null,
      status, minutes, null,
    ]);
  }
}
await insert("attendance", ["employee_id", "date", "clock_in", "clock_out", "status", "work_minutes", "notes"], attendanceRows);

/* hiring */
const jobs = [
  [1, "Senior Frontend Engineer", 1, "Bengaluru, IN", "full_time", "hybrid", "Own the TerraHR web experience end to end — from design-system components to fast, accessible pages.", "6+ years with React/Next.js, strong CSS and accessibility fundamentals, care for craft.", 1800000, 2600000, 2, "open", prevWeekday(today, 18), 4],
  [2, "Product Designer", 2, "Bengaluru, IN", "full_time", "hybrid", "Shape calm, human workflows across leave, payroll and people operations.", "4+ years product design, systems thinking, strong prototyping and research partnership.", 1200000, 1800000, 1, "open", prevWeekday(today, 12), 3],
  [3, "People Operations Partner", 3, "Bengaluru, IN", "full_time", "hybrid", "Partner with teams on onboarding, performance and everyday people care.", "5+ years in people ops, empathy, process design and strong communication.", 1000000, 1500000, 1, "open", prevWeekday(today, 9), 1],
  [4, "Data Analyst", 1, "Remote, IN", "full_time", "remote", "Turn workforce data into clear, actionable people insights.", "3+ years analytics, SQL fluency, thoughtful visual storytelling.", 900000, 1400000, 1, "on_hold", prevWeekday(today, 26), 6],
  [5, "Account Executive", 5, "Mumbai, IN", "full_time", "hybrid", "Guide mid-market teams from first conversation to confident rollout.", "4+ years SaaS closing experience, consultative approach.", 800000, 1200000, 2, "open", prevWeekday(today, 6), 18],
  [6, "Mobile Engineer", 1, "Bengaluru, IN", "full_time", "hybrid", "Build the TerraHR companion app for iOS and Android.", "React Native or native experience, offline-first thinking.", 1500000, 2200000, 1, "closed", prevWeekday(today, 40), 4],
];
await insert("job_openings", ["id", "title", "department_id", "location", "employment_type", "work_mode", "description", "requirements", "salary_min", "salary_max", "openings", "status", "posted_on", "hiring_manager_id"], jobs);

// id, jobId, first, last, email, phone, stage, source, rating, appliedOn, notes
const candidateData = [
  [1, 1, "Aisha", "Khan", "aisha.khan@example.com", "+91 90000 20001", "interview", "LinkedIn", 5, prevWeekday(today, 14), "Excellent systems thinking; strong take-home."],
  [2, 1, "Vikram", "Sethi", "vikram.sethi@example.com", "+91 90000 20002", "screening", "Referral", 4, prevWeekday(today, 9), "Referred by Arjun. Solid React depth."],
  [3, 1, "Elena", "Petrova", "elena.petrova@example.com", "+91 90000 20003", "applied", "Careers page", null, prevWeekday(today, 3), null],
  [4, 1, "Rahul", "Bose", "rahul.bose@example.com", "+91 90000 20004", "offer", "LinkedIn", 5, prevWeekday(today, 24), "Offer drafted; awaiting candidate response."],
  [5, 1, "Mira", "Kapoor", "mira.kapoor@example.com", "+91 90000 20005", "rejected", "Agency", 2, prevWeekday(today, 20), "Strong frontend, but limited accessibility experience."],
  [6, 2, "Noah", "Williams", "noah.williams@example.com", "+91 90000 20006", "interview", "Dribbble", 5, prevWeekday(today, 11), "Beautiful systems portfolio."],
  [7, 2, "Sana", "Iqbal", "sana.iqbal@example.com", "+91 90000 20007", "screening", "Referral", 4, prevWeekday(today, 7), "Great research instincts."],
  [8, 2, "Kabir", "Rao", "kabir.rao@example.com", "+91 90000 20008", "applied", "Careers page", null, prevWeekday(today, 2), null],
  [9, 2, "Jun", "Park", "jun.park@example.com", "+91 90000 20009", "hired", "LinkedIn", 5, prevWeekday(today, 32), "Accepted offer; joining next month."],
  [10, 3, "Fatima", "Ali", "fatima.ali@example.com", "+91 90000 20010", "interview", "Referral", 4, prevWeekday(today, 10), "Warm, structured people partner."],
  [11, 3, "Ravi", "Menon", "ravi.menon@example.com", "+91 90000 20011", "screening", "LinkedIn", 3, prevWeekday(today, 6), "Good operations background."],
  [12, 3, "Grace", "Kim", "grace.kim@example.com", "+91 90000 20012", "applied", "Careers page", null, prevWeekday(today, 4), null],
  [13, 4, "Omar", "Farouk", "omar.farouk@example.com", "+91 90000 20013", "screening", "LinkedIn", 4, prevWeekday(today, 15), "Strong SQL; waiting on role budget."],
  [14, 4, "Ira", "Deshpande", "ira.deshpande@example.com", "+91 90000 20014", "applied", "Referral", null, prevWeekday(today, 5), null],
  [15, 5, "Rebecca", "D'Souza", "rebecca.dsouza@example.com", "+91 90000 20015", "interview", "LinkedIn", 4, prevWeekday(today, 8), "Consultative and metrics-led."],
  [16, 5, "Sameer", "Jain", "sameer.jain@example.com", "+91 90000 20016", "screening", "Careers page", 3, prevWeekday(today, 3), "Good energy, early in pipeline."],
  [17, 5, "Tanvi", "Shah", "tanvi.shah@example.com", "+91 90000 20017", "applied", "Referral", null, prevWeekday(today, 1), null],
  [18, 6, "Nadia", "Hussein", "nadia.hussein@example.com", "+91 90000 20018", "hired", "Agency", 5, prevWeekday(today, 35), "Joined as Mobile Engineer."],
  [19, 1, "Leo", "Martins", "leo.martins@example.com", "+91 90000 20019", "interview", "LinkedIn", 4, prevWeekday(today, 6), "Great Next.js depth."],
  [20, 2, "Anika", "Sen", "anika.sen@example.com", "+91 90000 20020", "screening", "Dribbble", 4, prevWeekday(today, 4), "Strong visual craft."],
];
await insert(
  "candidates",
  ["id", "job_id", "first_name", "last_name", "email", "phone", "stage", "source", "rating", "applied_on", "notes"],
  candidateData,
);

// interviews
const interviewRows = [];
let interviewId = 1;
const interviewCandidates = [
  [1, 1, 4, 2, "video", "Google Meet", "Portfolio deep-dive and frontend architecture."],
  [6, 2, 3, 4, "video", "Google Meet", "Design systems walkthrough."],
  [10, 3, 1, 3, "onsite", "Bengaluru Studio · Room Neem", "People partner scenario interview."],
  [15, 5, 18, 3, "phone", "Phone", "Closing conversation and comp alignment."],
  [19, 1, 4, -2, "video", "Google Meet", "Technical screen completed."],
  [2, 1, 4, 5, "video", "Google Meet", "Screening call."],
  [7, 2, 3, 6, "onsite", "Bengaluru Studio · Room Teak", "Portfolio review."],
  [11, 3, 1, 8, "video", "Google Meet", "People ops case study."],
];
for (const [cand, job, interviewer, dayOffset, type, mode, notes] of interviewCandidates) {
  const scheduledDate = dayOffset >= 0 ? nextWeekday(today, dayOffset) : prevWeekday(today, Math.abs(dayOffset));
  const time = pick(["10:30", "11:30", "14:30", "16:00"]);
  interviewRows.push([
    interviewId++, cand, job, interviewer, ts(scheduledDate, time), type, mode,
    notes, dayOffset < 0 ? "completed" : "scheduled",
    dayOffset < 0 ? "Strong communication and thoughtful trade-offs. Recommend moving forward." : null,
    dayOffset < 0 ? 4 : null,
  ]);
}
await insert(
  "interviews",
  ["id", "candidate_id", "job_id", "interviewer_id", "scheduled_at", "type", "mode", "location", "status", "feedback", "rating"],
  interviewRows,
);

/* onboarding */
const standardTasks = (doneCount) => [
  ["offer", "Offer letter signed", "HR"],
  ["docs", "Identity & education documents verified", "HR"],
  ["assets", "Laptop and access card issued", "IT"],
  ["accounts", "Email, Slack and payroll accounts created", "IT"],
  ["induction", "TerraHR induction session", "People"],
  ["team", "Team introduction and buddy lunch", "Manager"],
  ["policies", "Policy acknowledgements completed", "Employee"],
  ["checkin", "30-day check-in scheduled", "Manager"],
].map(([id, label, owner], i) => ({ id, label, owner, done: i < doneCount }));

const onboardingRows = [
  [1, 25, addDays(today, 6), "scheduled", JSON.stringify(standardTasks(6)), 2],
  [2, 23, prevWeekday(today, 18), "in_progress", JSON.stringify(standardTasks(5)), 17],
  [3, 21, "2024-08-12", "completed", JSON.stringify(standardTasks(8)), 4],
  [4, 20, "2024-06-17", "completed", JSON.stringify(standardTasks(8)), 3],
  [5, 2, "2024-10-17", "completed", JSON.stringify(standardTasks(8)), 4],
];
await insert("onboarding", ["id", "employee_id", "start_date", "status", "tasks", "buddy_id"], onboardingRows);

/* expenses */
const expenseRows = [];
let expenseId = 1;
const pendingExpenses = [
  [5, "Client visit travel — Mumbai", "Travel", 24500, prevWeekday(today, 4), "Flights, taxi and one night stay for the Acme onboarding workshop.", "pending"],
  [2, "Standing desk and monitor", "Equipment", 48500, prevWeekday(today, 7), "Ergonomic setup approved by manager; invoice attached.", "pending"],
  [3, "Figma team seat renewal", "Software", 12000, prevWeekday(today, 2), "Annual design seat renewal for the product team.", "pending"],
  [10, "Team lunch — sprint close", "Meals", 3200, prevWeekday(today, 5), "Lunch for four during the release retrospective.", "pending"],
  [6, "Analytics course — SQL for product", "Training", 18000, prevWeekday(today, 9), "Six-week live course to support the people analytics roadmap.", "pending"],
  [11, "Onboarding offsite travel", "Travel", 15600, prevWeekday(today, 3), "Train and cab fares for the Bengaluru onboarding offsite.", "pending"],
  [17, "Client dinner — Meridian", "Meals", 8400, prevWeekday(today, 1), "Dinner with the Meridian buying committee.", "pending"],
  [12, "Home office router", "Equipment", 41000, prevWeekday(today, 11), "Mesh router needed for reliable on-call connectivity.", "pending"],
  [14, "Brand photography props", "Marketing", 15300, prevWeekday(today, 6), "Props and materials for the autumn brand shoot.", "pending"],
];
for (const [emp, title, cat, amount, date, desc, status] of pendingExpenses) {
  expenseRows.push([expenseId++, emp, title, cat, amount, date, desc, null, status, null, null, null, null, ts(prevWeekday(today, ri(0, 4)), "12:15")]);
}
const decidedExpenses = [
  [7, "Leadership offsite venue", "Travel", 68000, prevWeekday(today, 20), "Venue deposit for the leadership offsite.", "approved", 1, "Approved — please book against the people budget.", 3],
  [8, "Adobe Creative Cloud", "Software", 8400, prevWeekday(today, 18), "Monthly creative suite seat.", "reimbursed", 1, "Reimbursed in the October payroll cycle.", 12],
  [9, "Recruiting event booth", "Marketing", 35000, prevWeekday(today, 15), "Booth fee for the Bengaluru design meetup.", "reimbursed", 1, "Reimbursed.", 9],
  [13, "Reference books", "Training", 4200, prevWeekday(today, 13), "Two QA testing references.", "rejected", 1, "Please borrow from the studio library first.", 7],
  [16, "Team coffee subscription", "Meals", 2600, prevWeekday(today, 10), "Monthly coffee beans for the studio.", "approved", 1, "Approved.", 5],
  [18, "Conference ticket — SaaStr", "Training", 29500, prevWeekday(today, 11), "Conference pass for the marketing team.", "pending", null, null, null],
];
for (const [emp, title, cat, amount, date, desc, status, approver, note, daysAgo] of decidedExpenses) {
  const decided = status === "pending" ? null : ts(prevWeekday(today, daysAgo), "16:00");
  expenseRows.push([expenseId++, emp, title, cat, amount, date, desc, null, status, approver, decided, note, status === "reimbursed" ? decided : null, ts(prevWeekday(today, daysAgo + 2), "11:00")]);
}
await insert(
  "expense_claims",
  ["id", "employee_id", "title", "category", "amount", "expense_date", "description", "receipt_url", "status", "approver_id", "decided_at", "decision_note", "reimbursed_at", "created_at"],
  expenseRows,
);

/* support */
const ticketData = [
  [1, 2, "Laptop replacement request", "IT & Equipment", "high", "open", "My laptop fan has been failing since Monday and the machine shuts down during builds. Could we arrange a replacement or repair?", null],
  [2, 3, "Figma seat access for new designer", "Software Access", "medium", "in_progress", "Our new designer joins next week and needs a Figma editor seat plus access to the TerraHR design library.", 1],
  [3, 5, "Payroll deduction clarification", "Payroll", "high", "open", "My November payslip shows a health insurance deduction of ₹1,500, but I believe my plan should be ₹1,250. Could someone check?", 16],
  [4, 10, "ID card not working at studio door", "Facilities", "medium", "in_progress", "The access card works in the lobby but not on the fourth-floor door. I've been signing in manually.", 22],
  [5, 8, "Remote work equipment allowance", "Policy", "low", "resolved", "Could you confirm the home-office allowance for remote employees and what documents are needed?", 5],
  [6, 14, "Maternity leave policy details", "Leave & Benefits", "medium", "open", "I'd like to understand the parental leave policy and how the 90 days can be split for my situation.", 1],
  [7, 17, "Expense claim rejected incorrectly", "Payroll", "urgent", "open", "My client dinner claim was rejected with a note about the studio library, which seems like the wrong claim. Could we review?", 1],
  [8, 12, "Slack access after role change", "Software Access", "medium", "in_progress", "I moved to the platform team but still can't access the #incidents channel. Requesting the right permissions.", 22],
  [9, 20, "Interview room booking conflict", "Facilities", "low", "open", "Two research sessions were booked in the Neem room at the same time. Can we set up a booking rule?", 1],
  [10, 24, "Support rota overlap", "People Operations", "medium", "in_progress", "The evening support rota overlaps with Chloe's Friday shift. Hoping to rebalance before next week.", 5],
];
await insert(
  "support_tickets",
  ["id", "employee_id", "subject", "category", "priority", "status", "description", "assigned_to_id"],
  ticketData,
);

const messageRows = [];
let msgId = 1;
const messages = [
  [1, 2, "Sharing the service tag and a short video of the fan noise. Happy to drop it at IT whenever convenient."],
  [1, 1, "Thanks, Marcus. We've raised a repair ticket with the vendor and will keep a loaner ready for you today."],
  [1, 2, "That would be great — the loaner will keep the release on track. Thank you!"],
  [2, 3, "Also added a note about the new designer's start date in the onboarding checklist."],
  [2, 1, "Seat allocated and design library access granted. They'll receive the invite on their first day."],
  [3, 5, "Attaching the payslip snippet and my insurance enrolment confirmation for reference."],
  [4, 10, "No rush, but flagging that the quarterly audit needs the door logs corrected this week."],
  [5, 8, "Confirming the allowance covers a one-time desk setup up to ₹25,000 with receipts."],
  [6, 14, "Let me know if a call would help walk through the options."],
  [7, 17, "Apologies for the mix-up — it looks like the decision note was copied from another claim."],
  [10, 24, "Proposing to swap Friday evening with Simran, pending her approval."],
];
for (const [ticket, sender, body] of messages) {
  messageRows.push([msgId++, ticket, sender, body, ts(prevWeekday(today, ri(0, 2)), "14:20")]);
}
await insert("ticket_messages", ["id", "ticket_id", "sender_id", "body", "created_at"], messageRows);

/* activities */
const activityData = [
  [2, "joined", "Marcus Chen joined Product Engineering", 0, 18],
  [3, "leave", "Priya Nair submitted Annual Leave (3 days)", 0, 42],
  [12, "wfh", "Liam Patel's WFH request for next Tuesday was approved", 0, 65],
  [5, "expense", "Sofia Rodriguez submitted a ₹24,500 travel expense", 0, 120],
  [6, "attendance", "Maya Lin clocked in at 09:47 AM (Studio A)", 0, 180],
  [9, "hiring", "Amara Okafor moved Aisha Khan to Interview", 1, 2],
  [16, "payroll", "Meera Joshi generated November payslips for 25 employees", 1, 4],
  [11, "ticket", "Neha Kapoor opened an HR helpdesk ticket", 1, 6],
];
await insert(
  "activities",
  ["employee_id", "type", "message", "created_at"],
  activityData.map(([emp, type, message, days, mins]) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setMinutes(d.getMinutes() - mins);
    return [emp, type, message, d];
  }),
);

/* sequences */
const tables = [
  "departments", "employees", "users", "shifts", "shift_assignments", "attendance",
  "leave_types", "leave_balances", "leave_requests", "wfh_requests", "salary_structures",
  "salary_components", "employee_salaries", "payroll_runs", "payslips", "job_openings",
  "candidates", "interviews", "onboarding", "expense_claims", "support_tickets",
  "ticket_messages", "activities",
];
for (const t of tables) {
  await sql.query(
    `SELECT setval(pg_get_serial_sequence('${t}','id'), COALESCE((SELECT MAX(id) FROM ${t}), 1))`,
  );
}

console.log("✓ TerraHR seed complete");
console.log(`  Employees: ${employeeRows.length}`);
console.log(`  Attendance rows: ${attendanceRows.length}`);
console.log(`  Login: elena.vance@terrahr.io / ${DEMO_PASSWORD}`);
console.log(`  Login: marcus.chen@terrahr.io / ${DEMO_PASSWORD}`);
