import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { pgTable, serial, date } from "drizzle-orm/pg-core";

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);
const t = pgTable("leave_requests", {
  id: serial("id").primaryKey(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
});
const rows = await db.select().from(t).limit(3);
console.log(rows, typeof rows[0].startDate);
