import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  date,
  timestamp,
  jsonb,
  uuid,
  uniqueIndex,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* Organisation                                                       */
/* ------------------------------------------------------------------ */

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  color: text("color").default("#4a7c59").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const employees = pgTable(
  "employees",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull().unique(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    role: text("role", { enum: ["hr_admin", "employee"] }).default("employee").notNull(),
    jobTitle: text("job_title").notNull(),
    departmentId: integer("department_id").references(() => departments.id),
    managerId: integer("manager_id").references((): AnyPgColumn => employees.id),
    employmentType: text("employment_type", {
      enum: ["full_time", "part_time", "contract", "intern"],
    })
      .default("full_time")
      .notNull(),
    status: text("status", {
      enum: ["active", "probation", "on_leave", "terminated"],
    })
      .default("active")
      .notNull(),
    joinedOn: date("joined_on").notNull(),
    dateOfBirth: date("date_of_birth"),
    location: text("location").default("Remote, IN"),
    workMode: text("work_mode", { enum: ["onsite", "hybrid", "remote"] })
      .default("hybrid")
      .notNull(),
    bio: text("bio"),
    avatarColor: text("avatar_color").default("#4a7c59").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("employees_department_idx").on(t.departmentId)],
);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .unique()
    .references(() => employees.id, { onDelete: "cascade" }),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /** Set for accounts created or reset by HR until the person chooses their own password. */
  mustChangePassword: boolean("must_change_password").default(false).notNull(),
  /** Bumped on password change or email change, invalidating older sessions. */
  tokenVersion: integer("token_version").default(0).notNull(),
  failedLoginAttempts: integer("failed_login_attempts").default(0).notNull(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Attendance & shifts                                                */
/* ------------------------------------------------------------------ */

export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  graceMinutes: integer("grace_minutes").default(15).notNull(),
  days: text("days").default("Mon – Fri").notNull(),
  color: text("color").default("#4a7c59").notNull(),
  location: text("location").default("Remote — India"),
  assignedCount: integer("assigned_count").default(0).notNull(),
});

export const shiftAssignments = pgTable("shift_assignments", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  shiftId: integer("shift_id")
    .notNull()
    .references(() => shifts.id, { onDelete: "cascade" }),
  effectiveFrom: date("effective_from").notNull(),
});

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    employeeId: integer("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    clockIn: timestamp("clock_in", { withTimezone: true }),
    clockOut: timestamp("clock_out", { withTimezone: true }),
    status: text("status", {
      enum: ["present", "late", "absent", "half_day", "wfh", "on_leave"],
    })
      .default("present")
      .notNull(),
    workMinutes: integer("work_minutes").default(0).notNull(),
    notes: text("notes"),
  },
  (t) => [
    uniqueIndex("attendance_employee_date_uq").on(t.employeeId, t.date),
    index("attendance_date_idx").on(t.date),
  ],
);

/* ------------------------------------------------------------------ */
/* Leave & WFH                                                        */
/* ------------------------------------------------------------------ */

export const leaveTypes = pgTable("leave_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  annualQuota: integer("annual_quota").default(0).notNull(),
  paid: boolean("paid").default(true).notNull(),
  carryForward: boolean("carry_forward").default(false).notNull(),
  requiresApproval: boolean("requires_approval").default(true).notNull(),
  color: text("color").default("#4a7c59").notNull(),
  description: text("description"),
});

export const leaveBalances = pgTable(
  "leave_balances",
  {
    id: serial("id").primaryKey(),
    employeeId: integer("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    leaveTypeId: integer("leave_type_id")
      .notNull()
      .references(() => leaveTypes.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    allocated: integer("allocated").default(0).notNull(),
    used: integer("used").default(0).notNull(),
    pending: integer("pending").default(0).notNull(),
  },
  (t) => [uniqueIndex("leave_balance_uq").on(t.employeeId, t.leaveTypeId, t.year)],
);

export const leaveRequests = pgTable(
  "leave_requests",
  {
    id: serial("id").primaryKey(),
    employeeId: integer("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    leaveTypeId: integer("leave_type_id")
      .notNull()
      .references(() => leaveTypes.id),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    days: integer("days").notNull(),
    reason: text("reason").notNull(),
    status: text("status", {
      enum: ["pending", "approved", "rejected", "cancelled"],
    })
      .default("pending")
      .notNull(),
    approverId: integer("approver_id").references(() => employees.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("leave_requests_status_idx").on(t.status)],
);

export const wfhRequests = pgTable("wfh_requests", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  days: integer("days").notNull(),
  reason: text("reason").notNull(),
  status: text("status", {
    enum: ["pending", "approved", "rejected", "cancelled"],
  })
    .default("pending")
    .notNull(),
  approverId: integer("approver_id").references(() => employees.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  decisionNote: text("decision_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Payroll                                                            */
/* ------------------------------------------------------------------ */

export const salaryStructures = pgTable("salary_structures", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  effectiveFrom: date("effective_from").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const salaryComponents = pgTable("salary_components", {
  id: serial("id").primaryKey(),
  structureId: integer("structure_id")
    .notNull()
    .references(() => salaryStructures.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type", { enum: ["earning", "deduction"] }).notNull(),
  calcType: text("calc_type", { enum: ["fixed", "percent"] }).default("fixed").notNull(),
  amount: integer("amount").default(0).notNull(),
  taxable: boolean("taxable").default(true).notNull(),
});

export const employeeSalaries = pgTable("employee_salaries", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .unique()
    .references(() => employees.id, { onDelete: "cascade" }),
  structureId: integer("structure_id")
    .notNull()
    .references(() => salaryStructures.id),
  baseSalary: integer("base_salary").notNull(),
  effectiveFrom: date("effective_from").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const payrollRuns = pgTable("payroll_runs", {
  id: serial("id").primaryKey(),
  month: date("month").notNull(),
  name: text("name").notNull(),
  status: text("status", {
    enum: ["draft", "in_review", "approved", "paid"],
  })
    .default("draft")
    .notNull(),
  employeeCount: integer("employee_count").default(0).notNull(),
  totalGross: integer("total_gross").default(0).notNull(),
  totalDeductions: integer("total_deductions").default(0).notNull(),
  totalNet: integer("total_net").default(0).notNull(),
  processedById: integer("processed_by_id").references(() => employees.id),
  approvedById: integer("approved_by_id").references(() => employees.id),
  runDate: date("run_date"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payslips = pgTable(
  "payslips",
  {
    id: serial("id").primaryKey(),
    runId: integer("run_id")
      .notNull()
      .references(() => payrollRuns.id, { onDelete: "cascade" }),
    employeeId: integer("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    baseSalary: integer("base_salary").notNull(),
    gross: integer("gross").notNull(),
    deductions: integer("deductions").notNull(),
    net: integer("net").notNull(),
    breakdown: jsonb("breakdown")
      .$type<{ name: string; type: "earning" | "deduction"; amount: number }[]>()
      .default([])
      .notNull(),
    status: text("status", { enum: ["generated", "paid"] }).default("generated").notNull(),
    paidOn: date("paid_on"),
  },
  (t) => [uniqueIndex("payslip_run_employee_uq").on(t.runId, t.employeeId)],
);

/* ------------------------------------------------------------------ */
/* Hiring & onboarding                                                */
/* ------------------------------------------------------------------ */

export const jobOpenings = pgTable("job_openings", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  departmentId: integer("department_id").references(() => departments.id),
  location: text("location").default("Remote, IN").notNull(),
  employmentType: text("employment_type").default("full_time").notNull(),
  workMode: text("work_mode").default("hybrid").notNull(),
  description: text("description"),
  requirements: text("requirements"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  openings: integer("openings").default(1).notNull(),
  status: text("status", { enum: ["open", "on_hold", "closed", "draft"] })
    .default("open")
    .notNull(),
  postedOn: date("posted_on").notNull(),
  hiringManagerId: integer("hiring_manager_id").references(() => employees.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const candidates = pgTable("candidates", {
  id: serial("id").primaryKey(),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobOpenings.id, { onDelete: "cascade" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  stage: text("stage", {
    enum: ["applied", "screening", "interview", "offer", "hired", "rejected"],
  })
    .default("applied")
    .notNull(),
  source: text("source").default("LinkedIn").notNull(),
  rating: integer("rating"),
  appliedOn: date("applied_on").notNull(),
  resumeUrl: text("resume_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const interviews = pgTable("interviews", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobOpenings.id, { onDelete: "cascade" }),
  interviewerId: integer("interviewer_id").references(() => employees.id),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  type: text("type", { enum: ["video", "phone", "onsite"] }).default("video").notNull(),
  mode: text("mode"),
  location: text("location"),
  status: text("status", { enum: ["scheduled", "completed", "cancelled"] })
    .default("scheduled")
    .notNull(),
  feedback: text("feedback"),
  rating: integer("rating"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const onboarding = pgTable("onboarding", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  startDate: date("start_date").notNull(),
  status: text("status", { enum: ["scheduled", "in_progress", "completed"] })
    .default("scheduled")
    .notNull(),
  tasks: jsonb("tasks")
    .$type<{ id: string; label: string; done: boolean; owner: string }[]>()
    .default([])
    .notNull(),
  buddyId: integer("buddy_id").references(() => employees.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Expenses                                                           */
/* ------------------------------------------------------------------ */

export const expenseClaims = pgTable("expense_claims", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull(),
  amount: integer("amount").notNull(),
  expenseDate: date("expense_date").notNull(),
  description: text("description"),
  receiptUrl: text("receipt_url"),
  status: text("status", {
    enum: ["draft", "pending", "approved", "rejected", "reimbursed"],
  })
    .default("pending")
    .notNull(),
  approverId: integer("approver_id").references(() => employees.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  decisionNote: text("decision_note"),
  reimbursedAt: timestamp("reimbursed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Support                                                            */
/* ------------------------------------------------------------------ */

export const supportTickets = pgTable("support_tickets", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id")
    .notNull()
    .references(() => employees.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  category: text("category").notNull(),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] })
    .default("medium")
    .notNull(),
  status: text("status", { enum: ["open", "in_progress", "resolved", "closed"] })
    .default("open")
    .notNull(),
  description: text("description").notNull(),
  assignedToId: integer("assigned_to_id").references(() => employees.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const ticketMessages = pgTable("ticket_messages", {
  id: serial("id").primaryKey(),
  ticketId: integer("ticket_id")
    .notNull()
    .references(() => supportTickets.id, { onDelete: "cascade" }),
  senderId: integer("sender_id")
    .notNull()
    .references(() => employees.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Activity feed                                                      */
/* ------------------------------------------------------------------ */

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employees.id, {
    onDelete: "set null",
  }),
  type: text("type").default("info").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* ------------------------------------------------------------------ */
/* Live workspace feed (Neon Realtime)                                */
/* ------------------------------------------------------------------ */

export const liveUpdates = pgTable(
  "live_updates",
  {
    // Generated by the browser so optimistic rows and live rows share a key.
    id: uuid("id").primaryKey(),
    employeeId: integer("employee_id").references(() => employees.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("live_updates_created_at_idx").on(t.createdAt)],
);
