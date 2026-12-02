import { db } from "@/lib/db";
import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { NotFoundError } from "@/services/movie.service";
import { verifyVideoAsset } from "@/services/playback.service";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/video-assets/:id/verify — validate the stored playback ID
 * against the Mux API and persist the asset status (READY / ERRORED /
 * UNVERIFIED). Requires MUX_TOKEN_ID / MUX_TOKEN_SECRET on the server.
 */
export async function POST(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(async () => {
      const asset = await db.videoAsset.findUnique({ where: { id } });
      if (!asset) throw new NotFoundError("Video asset not found.");
      return verifyVideoAsset(asset);
    });
  });
}
