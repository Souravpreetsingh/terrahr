"use server";

import { sql } from "drizzle-orm";
import { db } from "@/db";
import { liveUpdates } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export type LiveWriteResult =
  | { kind: "committed"; txid: string }
  | { kind: "rejected"; reason: "UNAUTHENTICATED" | "INVALID_INPUT" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Write a feed post and return the transaction id from the same statement.
 * The client keeps its optimistic row until that txid arrives on the live
 * subscription. Author identity always comes from the verified session.
 */
export async function postLiveUpdate(input: {
  id: string;
  body: string;
}): Promise<LiveWriteResult> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) {
    return { kind: "rejected", reason: "UNAUTHENTICATED" };
  }

  const id = String(input.id ?? "");
  const body = String(input.body ?? "").trim();
  if (!UUID.test(id) || !body || body.length > 500) {
    return { kind: "rejected", reason: "INVALID_INPUT" };
  }

  const [row] = await db
    .insert(liveUpdates)
    .values({
      id,
      employeeId: user.employeeId,
      authorName: user.name,
      body,
    })
    .onConflictDoNothing({ target: liveUpdates.id })
    .returning({ txid: sql<string>`pg_current_xact_id()::text` });

  if (!row) return { kind: "rejected", reason: "INVALID_INPUT" };
  return { kind: "committed", txid: row.txid };
}
