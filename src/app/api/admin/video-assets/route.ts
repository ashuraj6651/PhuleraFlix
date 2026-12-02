import { fail, handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminCreateVideoAsset, adminListVideoAssets } from "@/services/movie.service";

/** GET /api/admin/video-assets — all registered Mux assets with status. */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    return runService(() => adminListVideoAssets());
  });
}

/**
 * POST /api/admin/video-assets — register an EXISTING Mux asset by playback
 * ID (no re-upload). Attach it to a movie (contentId) or episode (episodeId).
 */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body.");
    return runService(() => adminCreateVideoAsset(body));
  });
}
