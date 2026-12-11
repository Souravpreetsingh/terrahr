import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

const sql = neon(process.env.DATABASE_URL);
const raw = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

const statements = raw
  .split(/;\s*(?:\r?\n|$)/)
  .map((s) => s.trim())
  .filter((s) => s.length && !s.split("\n").every((line) => line.trim().startsWith("--")));

for (const statement of statements) {
  await sql.query(statement);
}
console.log(`Applied ${statements.length} statements.`);
