/**
 * FreelancersBix seed script.
 * Usage: node --env-file=.env.local scripts/seed.mjs
 *
 * The organisation is modelled on https://freelancersbix.com:
 * seven service lines plus People & Operations, a remote-first team in India,
 * and the "scoped, done, checked" delivery model described on the site.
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
const DEMO_PASSWORD = "Bix@2020";

/* ----------------------------- data -------------------------------- */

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
  [1, "FBX-001", "Simran", "Kaur", "simran.kaur@freelancersbix.com", "+91 98159 22201", "Founder & Director, People & Operations", 8, null, "full_time", "active", "2020-01-15", "1985-06-12", "Chandigarh, IN", "hybrid", "Started FreelancersBix in 2020 so scoping, doing and checking stay under one roof.", C.forest, "hr_admin"],
  [2, "FBX-002", "Harpreet", "Singh", "harpreet.singh@freelancersbix.com", "+91 98159 22202", "Accounting Lead", 1, 1, "full_time", "active", "2020-03-02", "1988-11-04", "Mohali, IN", "remote", "Leads foreign accounting — books current and totals checked twice.", C.green, "employee"],
  [3, "FBX-003", "Ananya", "Rao", "ananya.rao@freelancersbix.com", "+91 98159 22203", "Research Lead", 2, 1, "full_time", "active", "2021-05-17", "1990-02-22", "Bengaluru, IN", "remote", "Turns a business question into research someone can act on.", C.amber, "employee"],
  [4, "FBX-004", "Arjun", "Mehta", "arjun.mehta@freelancersbix.com", "+91 98159 22204", "Startup Support Lead", 3, 1, "full_time", "active", "2022-01-10", "1991-09-14", "Pune, IN", "remote", "Business models, pitch decks and market-entry groundwork.", C.teal, "employee"],
  [5, "FBX-005", "Nisha", "Verma", "nisha.verma@freelancersbix.com", "+91 98159 22205", "Data & Analysis Lead", 4, 1, "full_time", "active", "2021-08-23", "1992-04-03", "Hyderabad, IN", "remote", "From messy exports to plain-language answers.", C.plum, "employee"],
  [6, "FBX-006", "Rahul", "Bose", "rahul.bose@freelancersbix.com", "+91 98159 22206", "Writing & Editing Lead", 5, 1, "full_time", "active", "2022-04-11", "1989-12-19", "Kolkata, IN", "remote", "Researched writing and careful editing, with no filler.", C.clay, "employee"],
  [7, "FBX-007", "Priya", "Nair", "priya.nair@freelancersbix.com", "+91 98159 22207", "Academic Research Lead", 6, 1, "full_time", "active", "2021-11-08", "1993-07-28", "Kochi, IN", "remote", "Literature, methods and referencing — the work stays yours.", C.olive, "employee"],
  [8, "FBX-008", "Neha", "Kapoor", "neha.kapoor@freelancersbix.com", "+91 98159 22208", "Operations Manager", 7, 1, "full_time", "active", "2022-02-14", "1994-10-09", "Chandigarh, IN", "remote", "Keeps recurring admin and client files moving on time.", C.sand, "employee"],
  [9, "FBX-009", "Vikram", "Sethi", "vikram.sethi@freelancersbix.com", "+91 98159 22209", "Senior Virtual Assistant", 7, 8, "full_time", "active", "2023-03-06", "1996-01-25", "Ludhiana, IN", "remote", "Data entry, formatting and the details clients notice.", C.green, "employee"],
  [10, "FBX-010", "Sana", "Iqbal", "sana.iqbal@freelancersbix.com", "+91 98159 22210", "Data Entry Specialist", 7, 8, "contract", "active", "2024-01-15", "1997-05-17", "Jaipur, IN", "remote", "Careful lists, clean spreadsheets and a steady turnaround.", C.amber, "employee"],
  [11, "FBX-011", "Aisha", "Khan", "aisha.khan@freelancersbix.com", "+91 98159 22211", "Lead Research Associate", 7, 8, "full_time", "active", "2023-07-03", "1995-08-30", "Lucknow, IN", "remote", "Lead lists and desk research, with sources attached.", C.teal, "employee"],
  [12, "FBX-012", "Amara", "Okafor", "amara.okafor@freelancersbix.com", "+91 98159 22212", "HR Executive", 8, 1, "full_time", "active", "2022-06-20", "1991-03-11", "Chandigarh, IN", "hybrid", "Hiring, onboarding and everyday people care.", C.clay, "employee"],
  [13, "FBX-013", "Fatima", "Ali", "fatima.ali@freelancersbix.com", "+91 98159 22213", "Recruitment Coordinator", 8, 1, "full_time", "active", "2023-09-04", "1995-11-07", "Delhi, IN", "remote", "Keeps every application read and every shortlist moving.", C.plum, "employee"],
  [14, "FBX-014", "Chloe", "Fernandes", "chloe.fernandes@freelancersbix.com", "+91 98159 22214", "People Operations Partner", 8, 1, "full_time", "active", "2024-02-12", "1996-06-26", "Mumbai, IN", "remote", "Reviews, policies and the reviewer rota.", C.olive, "employee"],
  [15, "FBX-015", "Kabir", "Singh", "kabir.singh@freelancersbix.com", "+91 98159 22215", "Senior Accountant", 1, 2, "full_time", "active", "2022-03-21", "1987-01-19", "Chandigarh, IN", "remote", "Month-end close, reconciliations and clean payables.", C.sand, "employee"],
  [16, "FBX-016", "Meera", "Joshi", "meera.joshi@freelancersbix.com", "+91 98159 22216", "Bookkeeper", 1, 2, "full_time", "active", "2023-05-29", "1995-09-12", "Indore, IN", "remote", "Day-to-day bookkeeping in the client's own software.", C.forest, "employee"],
  [17, "FBX-017", "Rohan", "Iyer", "rohan.iyer@freelancersbix.com", "+91 98159 22217", "Business Research Analyst", 2, 3, "full_time", "active", "2022-12-05", "1993-05-09", "Chennai, IN", "remote", "Competitor and industry analysis with sources.", C.rust, "employee"],
  [18, "FBX-018", "Zara", "Sheikh", "zara.sheikh@freelancersbix.com", "+91 98159 22218", "Market Research Associate", 2, 3, "full_time", "probation", "2026-11-02", "1997-07-07", "Srinagar, IN", "remote", "Survey design and market mapping.", C.plum, "employee"],
  [19, "FBX-019", "Dev", "Malhotra", "dev.malhotra@freelancersbix.com", "+91 98159 22219", "Startup Business Analyst", 3, 4, "full_time", "active", "2024-03-04", "1994-03-25", "Gurugram, IN", "remote", "Feasibility studies and plans that survive a meeting.", C.green, "employee"],
  [20, "FBX-020", "Aditya", "Kulkarni", "aditya.kulkarni@freelancersbix.com", "+91 98159 22220", "Data Analyst", 4, 5, "full_time", "active", "2022-09-06", "1992-08-17", "Pune, IN", "remote", "Cleans the data, builds the model, explains the result.", C.teal, "employee"],
  [21, "FBX-021", "Ishaan", "Verma", "ishaan.verma@freelancersbix.com", "+91 98159 22221", "Excel & Statistics Specialist", 4, 5, "full_time", "active", "2024-01-15", "1998-04-01", "Noida, IN", "remote", "Spreadsheet models and statistical checks.", C.amber, "employee"],
  [22, "FBX-022", "Tanya", "Bhatt", "tanya.bhatt@freelancersbix.com", "+91 98159 22222", "Content Writer", 5, 6, "full_time", "active", "2023-08-21", "1994-02-08", "Ahmedabad, IN", "remote", "Website copy and articles that sound human.", C.clay, "employee"],
  [23, "FBX-023", "Anika", "Sen", "anika.sen@freelancersbix.com", "+91 98159 22223", "Editor & Proofreader", 5, 6, "contract", "active", "2024-06-17", "1996-12-30", "Kolkata, IN", "remote", "The second pair of eyes before anything is sent.", C.olive, "employee"],
  [24, "FBX-024", "Omar", "Farouk", "omar.farouk@freelancersbix.com", "+91 98159 22224", "Academic Research Associate", 6, 7, "full_time", "probation", "2026-10-06", "1998-09-21", "Hyderabad, IN", "remote", "Literature searches and citation cleanup.", C.sand, "employee"],
  [25, "FBX-025", "Daniel", "Roy", "daniel.roy@freelancersbix.com", "+91 98159 22225", "Junior Bookkeeper", 1, 2, "full_time", "probation", addDays(today, 6), "1999-02-03", "Kochi, IN", "remote", "Joining soon — learning the client books.", C.forest, "employee"],
];

const shifts = [
  [1, "General", "09:00", "18:00", 15, "Mon – Fri", C.green, "Remote — India"],
  [2, "Early", "07:00", "16:00", 10, "Mon – Fri", C.amber, "Remote — India"],
  [3, "Late", "13:00", "22:00", 15, "Mon – Fri", C.teal, "Remote — India"],
  [4, "Client Cover", "22:00", "07:00", 20, "Mon – Sun", C.plum, "Remote — India"],
];

const leaveTypes = [
  [1, "Annual Leave", "ANNUAL", 18, true, true, true, C.green, "Planned time away to rest and recharge."],
  [2, "Sick Leave", "SICK", 10, true, false, false, C.amber, "Short-notice leave for illness and recovery."],
  [3, "Casual Leave", "CASUAL", 8, true, false, true, C.teal, "Personal errands and life admin."],
  [4, "Parental Leave", "PARENTAL", 90, true, false, true, C.plum, "Caring for a new child, with flexibility."],
  [5, "Unpaid Leave", "UNPAID", 0, false, false, true, C.clay, "Longer leave without pay, by agreement."],
];

const salaryStructures = [
  [1, "Delivery — Full Time", "Core structure for full-time delivery roles.", "2024-04-01"],
  [2, "Senior Specialist", "Enhanced structure for senior specialists and leads.", "2024-04-01"],
  [3, "Leadership", "Structure for people leaders and directors.", "2024-04-01"],
  [4, "Contract Retainer", "Monthly retainer for contract team members.", "2025-01-01"],
];

const payout = {
  1: { name: "Delivery — Full Time", comps: [["Basic", "earning", "percent", 50], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 30], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1250]] },
  2: { name: "Senior Specialist", comps: [["Basic", "earning", "percent", 55], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 25], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1500]] },
  3: { name: "Leadership", comps: [["Basic", "earning", "percent", 60], ["House Rent Allowance", "earning", "percent", 20], ["Special Allowance", "earning", "percent", 20], ["Provident Fund", "deduction", "percent", 12], ["Professional Tax", "deduction", "fixed", 200], ["Health Insurance", "deduction", "fixed", 1800]] },
  4: { name: "Contract Retainer", comps: [["Retainer", "earning", "percent", 100], ["Tax Deducted at Source", "deduction", "percent", 10]] },
};
const salaryComponents = [];
for (const [id, s] of Object.entries(payout)) {
  for (const [name, type, calcType, amount] of s.comps) {
    salaryComponents.push([Number(id), name, type, calcType, amount, type === "earning"]);
  }
}

const monthlySalary = {
  1: 250000, 2: 180000, 3: 175000, 4: 170000, 5: 175000, 6: 160000, 7: 165000,
  8: 140000, 9: 85000, 10: 55000, 11: 95000, 12: 80000, 13: 70000, 14: 90000,
  15: 120000, 16: 75000, 17: 95000, 18: 65000, 19: 85000, 20: 90000, 21: 80000,
  22: 70000, 23: 65000, 24: 60000, 25: 55000,
};
function structureFor(employee) {
  const salary = monthlySalary[employee[0]];
  if (employee[9] === "contract") return 4;
  if (salary >= 160000) return 3;
  if (salary >= 95000) return 2;
  return 1;
}
const employeeSalaries = employeeRows.map((e) => [
  e[0],
  structureFor(e),
  monthlySalary[e[0]],
  e[11] < "2024-01-01" ? "2024-04-01" : e[11],
]);

/* ----------------------------- insert base ------------------------- */

console.log("Seeding FreelancersBix…");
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
  [1, 1, "2025-01-01"], [2, 1, "2025-01-01"], [3, 1, "2025-01-01"], [4, 1, "2025-01-01"],
  [5, 1, "2025-01-01"], [6, 3, "2025-01-01"], [7, 2, "2025-01-01"], [8, 1, "2025-01-01"],
  [9, 2, "2025-01-01"], [10, 4, "2025-01-01"], [11, 1, "2025-01-01"], [12, 1, "2025-01-01"],
  [13, 1, "2025-01-01"], [14, 1, "2025-01-01"], [15, 1, "2025-01-01"], [16, 2, "2025-01-01"],
  [17, 1, "2025-01-01"], [18, 2, "2025-01-01"], [19, 1, "2025-01-01"], [20, 1, "2025-01-01"],
  [21, 2, "2025-01-01"], [22, 3, "2025-01-01"], [23, 3, "2025-01-01"], [24, 2, "2025-01-01"],
  [25, 1, "2025-01-01"],
]);
await sql`UPDATE shifts s SET assigned_count = (SELECT count(*) FROM shift_assignments a WHERE a.shift_id = s.id)`;

await insert("leave_types", ["id", "name", "code", "annual_quota", "paid", "carry_forward", "requires_approval", "color", "description"], leaveTypes);

/* leaves */
const leaveRows = [];
let leaveId = 1;
const pendingLeavePeople = [
  [3, 1, 3, "Family trip to Coorg — flights already booked."],
  [5, 2, 1, "Down with a fever, resting at home."],
  [8, 3, 2, "Apartment move and paperwork."],
  [11, 1, 5, "Annual break before the research sprint."],
  [13, 3, 1, "Personal errand at the bank."],
  [15, 2, 2, "Recovering from a viral infection."],
  [16, 1, 4, "Sibling's wedding in Jaipur."],
  [20, 3, 1, "Home maintenance visit."],
  [22, 1, 3, "Short writing retreat."],
  [24, 2, 2, "Medical check-up and recovery."],
  [9, 1, 6, "Family holiday, planned in advance."],
  [21, 3, 1, "Cousin's engagement."],
];
pendingLeavePeople.forEach(([emp, type, days, reason]) => {
  const start = nextWeekday(today, ri(3, 18));
  leaveRows.push([
    leaveId++, emp, type, start, addDays(start, days - 1), days, reason,
    "pending", null, null, null, ts(prevWeekday(today, ri(0, 6)), `1${ri(0, 8)}:${pick(["05", "18", "32", "47"])}`),
  ]);
});
const approvedLeaves = [
  [4, 1, prevWeekday(today, 12), 3, "Short break after the report shipped."],
  [6, 3, prevWeekday(today, 8), 1, "Personal day."],
  [10, 1, nextWeekday(today, 24), 4, "Family wedding."],
  [17, 2, prevWeekday(today, 5), 2, "Recovery after dental surgery."],
  [23, 1, nextWeekday(today, 30), 5, "Annual leave."],
];
approvedLeaves.forEach(([emp, type, start, days, reason]) => {
  leaveRows.push([leaveId++, emp, type, start, addDays(start, days - 1), days, reason, "approved", 1, ts(prevWeekday(today, ri(1, 4)), "11:20"), "Approved — enjoy the time away.", ts(prevWeekday(today, ri(5, 8)), "10:05")]);
});
const rejectedLeaves = [
  [12, 1, addDays(today, 9), 8, "Extended trip during payroll close."],
  [18, 3, addDays(today, 4), 2, "Coverage unavailable that week."],
];
rejectedLeaves.forEach(([emp, type, start, days, reason]) => {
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
  [3, 2, "Deep-work sprint on the market study."],
  [8, 1, "Landlord visit in the afternoon."],
  [11, 3, "No commute during the monsoon alert."],
  [15, 2, "Home internet upgrade scheduled."],
  [22, 1, "Focused writing day."],
  [20, 2, "Analysis runs better from a quiet room."],
  [23, 1, "Evening review rota, working from home."],
];
pendingWfh.forEach(([emp, days, reason]) => {
  const start = nextWeekday(today, ri(2, 12));
  wfhRows.push([wfhId++, emp, start, addDays(start, days - 1), days, reason, "pending", null, null, null, ts(prevWeekday(today, ri(0, 5)), "09:30")]);
});
const approvedWfh = [
  [4, 3, "Remote client workshop week.", prevWeekday(today, 2)],
  [6, 2, "Writing workshop prep.", nextWeekday(today, 4)],
  [12, 1, "Society maintenance work.", prevWeekday(today, 1)],
];
approvedWfh.forEach(([emp, days, reason, start]) => {
  wfhRows.push([wfhId++, emp, start, addDays(start, days - 1), days, reason, "approved", 1, ts(prevWeekday(today, 2), "10:00"), null, ts(prevWeekday(today, 3), "09:20")]);
});
await insert("wfh_requests", ["id", "employee_id", "start_date", "end_date", "days", "reason", "status", "approver_id", "decided_at", "decision_note", "created_at"], wfhRows);

/* payroll */
const runs = [
  [1, startOfMonth(-3), `${monthLabel(startOfMonth(-3))} Payroll`, "paid", addDays(startOfMonth(-3), 27), 1, 1],
  [2, startOfMonth(-2), `${monthLabel(startOfMonth(-2))} Payroll`, "paid", addDays(startOfMonth(-2), 27), 1, 1],
  [3, startOfMonth(-1), `${monthLabel(startOfMonth(-1))} Payroll`, "in_review", addDays(startOfMonth(-1), 26), 1, null],
  [4, startOfMonth(0), `${monthLabel(startOfMonth(0))} Payroll`, "draft", null, null, null],
];
await insert("payroll_runs", ["id", "month", "name", "status", "run_date", "processed_by_id", "approved_by_id"], runs);

await insert("salary_structures", ["id", "name", "description", "effective_from"], salaryStructures);
await insert("salary_components", ["structure_id", "name", "type", "calc_type", "amount", "taxable"], salaryComponents);
await insert("employee_salaries", ["employee_id", "structure_id", "base_salary", "effective_from"], employeeSalaries);

function computePayslip(employee, baseSalary) {
  const structureId = structureFor(employee);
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
  const runDate = runs[run - 1][4];
  for (const e of employeeRows) {
    if (e[11] > runDate) continue;
    const empId = e[0];
    const base = monthlySalary[empId];
    const p = computePayslip(e, base);
    const paid = run < 3;
    payslipRows.push([
      payslipId++, run, empId, base, p.gross, p.deductions, p.net, JSON.stringify(p.breakdown),
      paid ? "paid" : "generated", paid ? runDate : null,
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
  [1, "Senior Research Analyst", 2, "Remote, IN", "full_time", "remote", "Own market, competitor and feasibility research for clients who need a clear answer, not a data dump.", "4+ years in business research, strong source discipline, clear writing and comfort with ambiguous briefs.", 1000000, 1500000, 2, "open", prevWeekday(today, 18), 3],
  [2, "Foreign Accounting Associate", 1, "Remote, IN", "full_time", "remote", "Keep day-to-day books current for small businesses outside India — reconciliations, payables, receivables and monthly summaries.", "2+ years bookkeeping, Xero or QuickBooks, reconciliation discipline and careful communication.", 700000, 1100000, 2, "open", prevWeekday(today, 12), 2],
  [3, "Data Analyst — Excel & Statistics", 4, "Remote, IN", "full_time", "remote", "Clean messy exports, build spreadsheet models and explain what the numbers mean in plain language.", "3+ years analysis, advanced Excel, survey and statistics fundamentals.", 800000, 1300000, 1, "open", prevWeekday(today, 9), 5],
  [4, "Content Writer & Editor", 5, "Remote, IN", "full_time", "remote", "Write and edit researched copy for websites, reports and documentation.", "2+ years writing, strong editing, respect for sources and clean structure.", 600000, 1000000, 1, "open", prevWeekday(today, 6), 6],
  [5, "Virtual Assistant / Operations Associate", 7, "Remote, IN", "full_time", "remote", "Handle recurring admin: data entry, formatting, research lists and file organisation.", "2+ years admin support, Excel or Google Sheets, and real care with details.", 420000, 650000, 2, "open", prevWeekday(today, 26), 8],
  [6, "Academic Research Associate", 6, "Remote, IN", "contract", "remote", "Support literature reviews, proposals, data interpretation and referencing.", "Postgraduate research experience, citation tools and academic writing.", 500000, 800000, 1, "on_hold", prevWeekday(today, 40), 7],
];
await insert("job_openings", ["id", "title", "department_id", "location", "employment_type", "work_mode", "description", "requirements", "salary_min", "salary_max", "openings", "status", "posted_on", "hiring_manager_id"], jobs);

// id, jobId, first, last, email, phone, stage, source, rating, appliedOn, notes
const candidateData = [
  [1, 1, "Nandini", "Rao", "nandini.rao@example.com", "+91 90000 20001", "interview", "LinkedIn", 5, prevWeekday(today, 14), "Strong source discipline; clear sample report."],
  [2, 1, "Kabir", "Anand", "kabir.anand@example.com", "+91 90000 20002", "screening", "Referral", 4, prevWeekday(today, 9), "Referred by Rohan. Solid market research depth."],
  [3, 1, "Elena", "Petrova", "elena.petrova@example.com", "+91 90000 20003", "applied", "Careers page", null, prevWeekday(today, 3), null],
  [4, 1, "Rahul", "Deshmukh", "rahul.deshmukh@example.com", "+91 90000 20004", "offer", "LinkedIn", 5, prevWeekday(today, 24), "Offer drafted; awaiting candidate response."],
  [5, 1, "Mira", "Kapoor", "mira.kapoor@example.com", "+91 90000 20005", "rejected", "Agency", 2, prevWeekday(today, 20), "Good writing, but limited primary-research experience."],
  [6, 2, "Simran", "Bedi", "simran.bedi@example.com", "+91 90000 20006", "interview", "LinkedIn", 5, prevWeekday(today, 11), "Xero and reconciliation test was excellent."],
  [7, 2, "Sana", "Qureshi", "sana.qureshi@example.com", "+91 90000 20007", "screening", "Referral", 4, prevWeekday(today, 7), "Careful with numbers and clear with clients."],
  [8, 2, "Kabir", "Rao", "kabir.rao@example.com", "+91 90000 20008", "applied", "Careers page", null, prevWeekday(today, 2), null],
  [9, 2, "Jun", "Park", "jun.park@example.com", "+91 90000 20009", "hired", "LinkedIn", 5, prevWeekday(today, 32), "Accepted offer; joining next month."],
  [10, 3, "Omar", "Siddiqui", "omar.siddiqui@example.com", "+91 90000 20010", "interview", "Referral", 4, prevWeekday(today, 10), "Strong SQL and clean visual storytelling."],
  [11, 3, "Ravi", "Menon", "ravi.menon@example.com", "+91 90000 20011", "screening", "LinkedIn", 3, prevWeekday(today, 6), "Good Excel depth; early in pipeline."],
  [12, 3, "Grace", "Kim", "grace.kim@example.com", "+91 90000 20012", "applied", "Careers page", null, prevWeekday(today, 4), null],
  [13, 4, "Ira", "Deshpande", "ira.deshpande@example.com", "+91 90000 20013", "screening", "LinkedIn", 4, prevWeekday(today, 15), "Thoughtful writer; waiting on role budget."],
  [14, 4, "Noah", "Williams", "noah.williams@example.com", "+91 90000 20014", "applied", "Referral", null, prevWeekday(today, 5), null],
  [15, 5, "Rebecca", "D'Souza", "rebecca.dsouza@example.com", "+91 90000 20015", "interview", "LinkedIn", 4, prevWeekday(today, 8), "Clear, careful admin test."],
  [16, 5, "Sameer", "Jain", "sameer.jain@example.com", "+91 90000 20016", "screening", "Careers page", 3, prevWeekday(today, 3), "Good energy, early in pipeline."],
  [17, 5, "Tanvi", "Shah", "tanvi.shah@example.com", "+91 90000 20017", "applied", "Referral", null, prevWeekday(today, 1), null],
  [18, 6, "Nadia", "Hussein", "nadia.hussein@example.com", "+91 90000 20018", "hired", "Agency", 5, prevWeekday(today, 35), "Joined as Academic Research Associate."],
  [19, 1, "Leo", "Martins", "leo.martins@example.com", "+91 90000 20019", "interview", "LinkedIn", 4, prevWeekday(today, 6), "Strong mixed-methods background."],
  [20, 2, "Anika", "Bose", "anika.bose@example.com", "+91 90000 20020", "screening", "Careers page", 4, prevWeekday(today, 4), "Good spreadsheet samples."],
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
  [1, 1, 3, 2, "video", "Google Meet", "Research portfolio and source-quality discussion."],
  [6, 2, 2, 4, "video", "Google Meet", "Reconciliation walkthrough."],
  [10, 3, 5, 3, "video", "Google Meet", "Data case study review."],
  [15, 5, 8, 3, "phone", "Phone", "Closing conversation and scope alignment."],
  [19, 1, 3, -2, "video", "Google Meet", "Technical screen completed."],
  [2, 1, 3, 5, "video", "Google Meet", "Screening call."],
  [7, 2, 2, 6, "video", "Google Meet", "Accounting test review."],
  [11, 3, 5, 8, "video", "Google Meet", "Data case study."],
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
  ["scope", "Written scope and reviewer assigned", "People"],
  ["docs", "Identity & education documents verified", "HR"],
  ["accounts", "Email, Slack and payroll accounts created", "Ops"],
  ["induction", "FreelancersBix induction session", "People"],
  ["team", "Team introduction and buddy call", "Manager"],
  ["policies", "Policy acknowledgements completed", "Employee"],
  ["checkin", "30-day check-in scheduled", "Manager"],
].map(([id, label, owner], i) => ({ id, label, owner, done: i < doneCount }));

const onboardingRows = [
  [1, 25, addDays(today, 6), "scheduled", JSON.stringify(standardTasks(6)), 16],
  [2, 18, prevWeekday(today, 18), "in_progress", JSON.stringify(standardTasks(5)), 17],
  [3, 24, "2026-10-06", "completed", JSON.stringify(standardTasks(8)), 7],
  [4, 21, "2024-01-15", "completed", JSON.stringify(standardTasks(8)), 5],
  [5, 2, "2020-03-02", "completed", JSON.stringify(standardTasks(8)), 1],
];
await insert("onboarding", ["id", "employee_id", "start_date", "status", "tasks", "buddy_id"], onboardingRows);

/* expenses */
const expenseRows = [];
let expenseId = 1;
const pendingExpenses = [
  [14, "Client research trip — Delhi", "Travel", 24500, prevWeekday(today, 4), "Train, taxi and one night stay for a client briefing.", "pending"],
  [20, "Standing desk and monitor", "Equipment", 48500, prevWeekday(today, 7), "Ergonomic setup approved by the data lead; invoice attached.", "pending"],
  [6, "Reference and style-guide tools", "Software", 12000, prevWeekday(today, 2), "Annual writing and editing tool renewal for the team.", "pending"],
  [22, "Team lunch — project close", "Meals", 3200, prevWeekday(today, 5), "Lunch for four after the research report shipped.", "pending"],
  [5, "Advanced Excel and statistics course", "Training", 18000, prevWeekday(today, 9), "Six-week live course to support the analysis roadmap.", "pending"],
  [12, "Onboarding kit courier", "Travel", 15600, prevWeekday(today, 3), "Courier and printing for new-joiner materials.", "pending"],
  [19, "Client dinner — Meridian", "Meals", 8400, prevWeekday(today, 1), "Dinner with the client's founding team.", "pending"],
  [9, "Home office headset", "Equipment", 41000, prevWeekday(today, 11), "Noise-cancelling headset for client calls.", "pending"],
  [23, "Academic reference database", "Software", 15300, prevWeekday(today, 6), "Subscription for literature and citation work.", "pending"],
];
for (const [emp, title, cat, amount, date, desc, status] of pendingExpenses) {
  expenseRows.push([expenseId++, emp, title, cat, amount, date, desc, null, status, null, null, null, null, ts(prevWeekday(today, ri(0, 4)), "12:15")]);
}
const decidedExpenses = [
  [8, "Leadership offsite venue", "Travel", 68000, prevWeekday(today, 20), "Venue deposit for the annual planning offsite.", "approved", 1, "Approved — book against the people budget.", 3],
  [21, "Microsoft 365 renewal", "Software", 8400, prevWeekday(today, 18), "Annual spreadsheet and document suite.", "reimbursed", 1, "Reimbursed in the October payroll cycle.", 12],
  [13, "Hiring event listing", "Marketing", 35000, prevWeekday(today, 15), "Job-board listing for research and accounting roles.", "reimbursed", 1, "Reimbursed.", 9],
  [16, "Bookkeeping reference books", "Training", 4200, prevWeekday(today, 13), "Two reconciliation references.", "rejected", 1, "Please use the shared library first.", 7],
  [11, "Team coffee subscription", "Meals", 2600, prevWeekday(today, 10), "Monthly coffee beans for the remote team.", "approved", 1, "Approved.", 5],
  [17, "Conference ticket — ResearchCon", "Training", 29500, prevWeekday(today, 11), "Conference pass for the research team.", "pending", null, null, null],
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
  [1, 2, "Laptop replacement request", "IT & Equipment", "high", "open", "My laptop fan has been failing since Monday and the machine shuts down during client work. Could we arrange a replacement or repair?", null],
  [2, 22, "Writing tool access for new joiner", "Software Access", "medium", "in_progress", "Our new writer joins next week and needs a writing-tool seat plus access to the FreelancersBix brand library.", 1],
  [3, 16, "Payslip deduction clarification", "Payroll", "high", "open", "My November payslip shows a health insurance deduction of ₹1,500, but I believe my plan should be ₹1,250. Could someone check?", 15],
  [4, 11, "Client folder access not working", "Software Access", "medium", "in_progress", "The shared drive works in the browser but the client folder won't open on my laptop. I've been asking for files manually.", 8],
  [5, 24, "Remote work equipment allowance", "Policy", "low", "resolved", "Could you confirm the home-office allowance for remote employees and what documents are needed?", 5],
  [6, 13, "Parental leave policy details", "Leave & Benefits", "medium", "open", "I'd like to understand the parental leave policy and how the 90 days can be split for my situation.", 12],
  [7, 19, "Expense claim rejected incorrectly", "Payroll", "urgent", "open", "My client dinner claim was rejected with a note about the shared library, which seems like the wrong claim. Could we review?", 1],
  [8, 10, "Slack access after team change", "Software Access", "medium", "in_progress", "I moved to the research pod but still can't access the #client-delivery channel. Requesting the right permissions.", 8],
  [9, 18, "Interview slot booking conflict", "Facilities", "low", "open", "Two candidate interviews were booked in the same slot. Can we set up a shared booking rule?", 1],
  [10, 14, "Reviewer rota overlap", "People Operations", "medium", "in_progress", "The reviewer rota overlaps with Fatima's Friday shift. Hoping to rebalance before next week.", 1],
];
await insert(
  "support_tickets",
  ["id", "employee_id", "subject", "category", "priority", "status", "description", "assigned_to_id"],
  ticketData,
);

const messageRows = [];
let msgId = 1;
const messages = [
  [1, 2, "Sharing the service tag and a short video of the fan noise. Happy to send it to IT whenever convenient."],
  [1, 1, "Thanks, Harpreet. We've raised a repair ticket with the vendor and will keep a loaner ready today."],
  [1, 2, "That would be great — the loaner keeps the client deadline on track. Thank you!"],
  [2, 22, "Also added a note about the new writer's start date in the onboarding checklist."],
  [2, 1, "Seat allocated and brand library access granted. They'll receive the invite on day one."],
  [3, 16, "Attaching the payslip snippet and my insurance enrolment confirmation for reference."],
  [4, 11, "No rush, but flagging that the client audit needs the folder access fixed this week."],
  [5, 24, "Confirming the allowance covers a one-time desk setup up to ₹25,000 with receipts."],
  [6, 13, "Let me know if a call would help walk through the options."],
  [7, 19, "Apologies for the mix-up — it looks like the decision note was copied from another claim."],
  [10, 14, "Proposing to swap Friday evening with Amara, pending her approval."],
];
for (const [ticket, sender, body] of messages) {
  messageRows.push([msgId++, ticket, sender, body, ts(prevWeekday(today, ri(0, 2)), "14:20")]);
}
await insert("ticket_messages", ["id", "ticket_id", "sender_id", "body", "created_at"], messageRows);

/* activities */
const activityData = [
  [2, "joined", "Harpreet Singh joined Foreign Accounting", 0, 18],
  [3, "leave", "Ananya Rao submitted Annual Leave (3 days)", 0, 42],
  [5, "wfh", "Nisha Verma's WFH request for next Tuesday was approved", 0, 65],
  [14, "expense", "Chloe Fernandes submitted a ₹24,500 research travel expense", 0, 120],
  [9, "attendance", "Vikram Sethi clocked in at 09:47 AM (Remote — India)", 0, 180],
  [13, "hiring", "Fatima Ali moved Nandini Rao to Interview", 1, 2],
  [1, "payroll", "Simran Kaur generated November payslips for the team", 1, 4],
  [12, "ticket", "Amara Okafor opened an HR helpdesk ticket", 1, 6],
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

console.log("✓ FreelancersBix seed complete");
console.log(`  Employees: ${employeeRows.length}`);
console.log(`  Departments: ${departments.length}`);
console.log(`  Attendance rows: ${attendanceRows.length}`);
console.log(`  Login: simran.kaur@freelancersbix.com / ${DEMO_PASSWORD}`);
console.log(`  Login: harpreet.singh@freelancersbix.com / ${DEMO_PASSWORD}`);
