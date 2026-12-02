import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminCreateEpisode } from "@/services/movie.service";

/** POST /api/admin/seasons/:id/episodes — add an episode (with its own video asset later). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    return runService(() => adminCreateEpisode(id, body));
  });
}
