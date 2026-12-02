import { ok, handleRoute } from "@/lib/api";
import { getApiUser } from "@/lib/permissions";
import { createPlaybackSession } from "@/services/playback.service";

/**
 * GET /api/playback/[videoAssetId] — mint a short-lived signed Mux playback
 * token for an authenticated, active user. The playback ID comes from the
 * database at request time, so swapping it in the dashboard takes effect
 * immediately with no redeploy. Mux secrets never leave the server.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ videoAssetId: string }> }) {
  return handleRoute(async () => {
    const user = await getApiUser();
    if (!user) {
      return Response.json(
        { ok: false, error: "You must be signed in to watch this title.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const { videoAssetId } = await ctx.params;
    const result = await createPlaybackSession(user, videoAssetId);
    if (!result.ok) {
      return Response.json(
        { ok: false, error: result.failure.message, code: result.failure.code },
        { status: result.failure.httpStatus }
      );
    }
    return ok(result.session);
  });
}
