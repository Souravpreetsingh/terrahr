import { getCurrentUser } from "@/lib/auth";
import { sealLiveUpdates } from "@/lib/realtime";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * Renewal endpoint for the sealed live query. A Server Action would queue
 * behind pending writes, so renewals go through a Route Handler.
 */
export async function POST() {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401, headers: noStore });
  }

  // The feed is visible to every signed-in team member. The query is sealed
  // here, so the browser cannot change its SQL or read anyone else's data.
  return Response.json(await sealLiveUpdates(), { headers: noStore });
}
