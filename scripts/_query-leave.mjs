import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
console.log("today", await sql`select current_date as today`);
console.log("types", await sql`select * from leave_types order by id`);
console.log(
  "balances",
  await sql`select lb.employee_id, e.first_name, lb.leave_type_id, lb.year, lb.allocated, lb.used, lb.pending from leave_balances lb join employees e on e.id=lb.employee_id order by lb.employee_id, lb.leave_type_id limit 20`,
);
console.log(
  "leave",
  await sql`select id, employee_id, leave_type_id, start_date, end_date, days, status, decision_note from leave_requests order by id`,
);
console.log(
  "wfh",
  await sql`select id, employee_id, start_date, end_date, days, status, decision_note from wfh_requests order by id`,
);
console.log(
  "hr users",
  await sql`select e.id, e.first_name, e.last_name, e.role, u.email from users u join employees e on e.id=u.employee_id where e.role='hr_admin'`,
);
console.log(
  "activity count",
  await sql`select count(*) from activities`,
);
