import { createRealtime, rawSql } from "@neon/realtime/server";

/**
 * Shape returned by the live query. Keys are snake_case because Neon Realtime
 * builds live rows from Postgres result column names.
 */
export type LiveUpdateRow = {
  id: string;
  employee_id: number | null;
  author_name: string;
  body: string;
  created_at: Date;
};

export function liveUpdatesQuery() {
  return rawSql<LiveUpdateRow>(
    `SELECT id, employee_id, author_name, body, created_at
     FROM live_updates
     ORDER BY created_at DESC, id DESC
     LIMIT 30`,
  );
}

type RealtimeServer = ReturnType<typeof createRealtime>;

let server: RealtimeServer | undefined;

function getRealtime() {
  if (server) return server;

  const secret = process.env.NEON_REALTIME_SECRET;
  const databaseUrl = process.env.DATABASE_URL;
  if (!secret) throw new Error("NEON_REALTIME_SECRET is not set");
  if (!databaseUrl) throw new Error("DATABASE_URL is not set");

  const db = new URL(databaseUrl).pathname.slice(1);
  if (!db) throw new Error("DATABASE_URL does not include a database name");

  // Created on first use: `next build` imports modules without runtime secrets.
  server = createRealtime({ secret, db });
  return server;
}

/** Seal the feed query for one request. Sealing is local encryption, no network call. */
export async function sealLiveUpdates() {
  return getRealtime().seal({ query: liveUpdatesQuery() });
}
