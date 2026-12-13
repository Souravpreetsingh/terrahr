-- FreelancersBix HR schema (idempotent reset)
DROP TABLE IF EXISTS live_updates, ticket_messages, support_tickets, activities, expense_claims,
  onboarding, interviews, candidates, job_openings, payslips, payroll_runs,
  employee_salaries, salary_components, salary_structures, wfh_requests, leave_requests,
  leave_balances, leave_types, attendance, shift_assignments, shifts, users, employees,
  departments CASCADE;

CREATE TABLE departments (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text,
  color text NOT NULL DEFAULT '#4a7c59',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE employees (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  role text NOT NULL DEFAULT 'employee' CHECK (role IN ('hr_admin','employee')),
  job_title text NOT NULL,
  department_id integer REFERENCES departments(id),
  manager_id integer REFERENCES employees(id),
  employment_type text NOT NULL DEFAULT 'full_time' CHECK (employment_type IN ('full_time','part_time','contract','intern')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','probation','on_leave','terminated')),
  joined_on date NOT NULL,
  date_of_birth date,
  location text DEFAULT 'Remote, IN',
  work_mode text NOT NULL DEFAULT 'hybrid' CHECK (work_mode IN ('onsite','hybrid','remote')),
  bio text,
  avatar_color text NOT NULL DEFAULT '#4a7c59',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX employees_department_idx ON employees(department_id);

CREATE TABLE users (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  must_change_password boolean NOT NULL DEFAULT false,
  token_version integer NOT NULL DEFAULT 0,
  failed_login_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  password_changed_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE shifts (
  id serial PRIMARY KEY,
  name text NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  grace_minutes integer NOT NULL DEFAULT 15,
  days text NOT NULL DEFAULT 'Mon – Fri',
  color text NOT NULL DEFAULT '#4a7c59',
  location text DEFAULT 'Remote — India',
  assigned_count integer NOT NULL DEFAULT 0
);

CREATE TABLE shift_assignments (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  shift_id integer NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  effective_from date NOT NULL
);

CREATE TABLE attendance (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date date NOT NULL,
  clock_in timestamptz,
  clock_out timestamptz,
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present','late','absent','half_day','wfh','on_leave')),
  work_minutes integer NOT NULL DEFAULT 0,
  notes text
);
CREATE UNIQUE INDEX attendance_employee_date_uq ON attendance(employee_id, date);
CREATE INDEX attendance_date_idx ON attendance(date);

CREATE TABLE leave_types (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  annual_quota integer NOT NULL DEFAULT 0,
  paid boolean NOT NULL DEFAULT true,
  carry_forward boolean NOT NULL DEFAULT false,
  requires_approval boolean NOT NULL DEFAULT true,
  color text NOT NULL DEFAULT '#4a7c59',
  description text
);

CREATE TABLE leave_balances (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type_id integer NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
  year integer NOT NULL,
  allocated integer NOT NULL DEFAULT 0,
  used integer NOT NULL DEFAULT 0,
  pending integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX leave_balance_uq ON leave_balances(employee_id, leave_type_id, year);

CREATE TABLE leave_requests (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type_id integer NOT NULL REFERENCES leave_types(id),
  start_date date NOT NULL,
  end_date date NOT NULL,
  days integer NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  approver_id integer REFERENCES employees(id),
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leave_requests_status_idx ON leave_requests(status);

CREATE TABLE wfh_requests (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  days integer NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  approver_id integer REFERENCES employees(id),
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE salary_structures (
  id serial PRIMARY KEY,
  name text NOT NULL,
  description text,
  effective_from date NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE salary_components (
  id serial PRIMARY KEY,
  structure_id integer NOT NULL REFERENCES salary_structures(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('earning','deduction')),
  calc_type text NOT NULL DEFAULT 'fixed' CHECK (calc_type IN ('fixed','percent')),
  amount integer NOT NULL DEFAULT 0,
  taxable boolean NOT NULL DEFAULT true
);

CREATE TABLE employee_salaries (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL UNIQUE REFERENCES employees(id) ON DELETE CASCADE,
  structure_id integer NOT NULL REFERENCES salary_structures(id),
  base_salary integer NOT NULL,
  effective_from date NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE payroll_runs (
  id serial PRIMARY KEY,
  month date NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','paid')),
  employee_count integer NOT NULL DEFAULT 0,
  total_gross integer NOT NULL DEFAULT 0,
  total_deductions integer NOT NULL DEFAULT 0,
  total_net integer NOT NULL DEFAULT 0,
  processed_by_id integer REFERENCES employees(id),
  approved_by_id integer REFERENCES employees(id),
  run_date date,
  approved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payslips (
  id serial PRIMARY KEY,
  run_id integer NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  base_salary integer NOT NULL,
  gross integer NOT NULL,
  deductions integer NOT NULL,
  net integer NOT NULL,
  breakdown jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'generated' CHECK (status IN ('generated','paid')),
  paid_on date
);
CREATE UNIQUE INDEX payslip_run_employee_uq ON payslips(run_id, employee_id);

CREATE TABLE job_openings (
  id serial PRIMARY KEY,
  title text NOT NULL,
  department_id integer REFERENCES departments(id),
  location text NOT NULL DEFAULT 'Remote, IN',
  employment_type text NOT NULL DEFAULT 'full_time',
  work_mode text NOT NULL DEFAULT 'hybrid',
  description text,
  requirements text,
  salary_min integer,
  salary_max integer,
  openings integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','on_hold','closed','draft')),
  posted_on date NOT NULL,
  hiring_manager_id integer REFERENCES employees(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidates (
  id serial PRIMARY KEY,
  job_id integer NOT NULL REFERENCES job_openings(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  stage text NOT NULL DEFAULT 'applied' CHECK (stage IN ('applied','screening','interview','offer','hired','rejected')),
  source text NOT NULL DEFAULT 'LinkedIn',
  rating integer,
  applied_on date NOT NULL,
  resume_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE interviews (
  id serial PRIMARY KEY,
  candidate_id integer NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  job_id integer NOT NULL REFERENCES job_openings(id) ON DELETE CASCADE,
  interviewer_id integer REFERENCES employees(id),
  scheduled_at timestamptz NOT NULL,
  type text NOT NULL DEFAULT 'video' CHECK (type IN ('video','phone','onsite')),
  mode text,
  location text,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  feedback text,
  rating integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE onboarding (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed')),
  tasks jsonb NOT NULL DEFAULT '[]',
  buddy_id integer REFERENCES employees(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE expense_claims (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  amount integer NOT NULL,
  expense_date date NOT NULL,
  description text,
  receipt_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('draft','pending','approved','rejected','reimbursed')),
  approver_id integer REFERENCES employees(id),
  decided_at timestamptz,
  decision_note text,
  reimbursed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE support_tickets (
  id serial PRIMARY KEY,
  employee_id integer NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  subject text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  description text NOT NULL,
  assigned_to_id integer REFERENCES employees(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ticket_messages (
  id serial PRIMARY KEY,
  ticket_id integer NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id integer NOT NULL REFERENCES employees(id),
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activities (
  id serial PRIMARY KEY,
  employee_id integer REFERENCES employees(id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'info',
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Live workspace feed. A primary key gives Realtime a stable replica identity.
CREATE TABLE live_updates (
  id uuid PRIMARY KEY,
  employee_id integer REFERENCES employees(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX live_updates_created_at_idx ON live_updates(created_at);

-- keep serial sequences in sync after explicit-id seeding
SELECT setval(pg_get_serial_sequence('departments','id'), 1, false);
