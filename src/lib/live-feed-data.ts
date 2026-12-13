import type { SealedLiveQuery } from "@neon/realtime/client";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { liveUpdates } from "@/db/schema";
import { sealLiveUpdates, type LiveUpdateRow } from "@/lib/realtime";

export type LiveFeedData = {
  initialRows: LiveUpdateRow[];
  sealedQuery: SealedLiveQuery<LiveUpdateRow> | null;
  realtimeUrl: string | null;
};

/**
 * Read the first rows and seal the same query in one place. If Realtime is not
 * configured yet, the dashboard still renders the rows without a live socket.
 */
export async function loadLiveFeed(limit = 30): Promise<LiveFeedData> {
  const rows = await db
    .select({
      id: liveUpdates.id,
      employeeId: liveUpdates.employeeId,
      authorName: liveUpdates.authorName,
      body: liveUpdates.body,
      createdAt: liveUpdates.createdAt,
    })
    .from(liveUpdates)
    .orderBy(desc(liveUpdates.createdAt), desc(liveUpdates.id))
    .limit(limit);

  const initialRows: LiveUpdateRow[] = rows.map((row) => ({
    id: row.id,
    employee_id: row.employeeId,
    author_name: row.authorName,
    body: row.body,
    created_at: row.createdAt,
  }));

  const realtimeUrl = process.env.NEON_REALTIME_URL ?? null;
  if (!realtimeUrl || !process.env.NEON_REALTIME_SECRET) {
    return { initialRows, sealedQuery: null, realtimeUrl };
  }

  try {
    const sealedQuery = await sealLiveUpdates();
    return { initialRows, sealedQuery, realtimeUrl };
  } catch (error) {
    console.error("[realtime] could not seal live feed", error);
    return { initialRows, sealedQuery: null, realtimeUrl };
  }
}
