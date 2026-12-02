import { fail, handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminDeleteVideoAsset, adminUpdateVideoAsset } from "@/services/movie.service";

type Ctx = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/video-assets/:id — edit label/status/primary or REPLACE
 * the Mux playback ID. The player reads the ID from the database on every
 * session, so changes apply immediately — no redeploy.
 */
export async function PATCH(req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body.");
    return runService(() => adminUpdateVideoAsset(id, body));
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminDeleteVideoAsset(id));
  });
}
