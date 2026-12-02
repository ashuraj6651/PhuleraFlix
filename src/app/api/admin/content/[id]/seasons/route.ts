import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminCreateSeason } from "@/services/movie.service";

/** POST /api/admin/content/:id/seasons — add a season to a series. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    return runService(() => adminCreateSeason(id, body));
  });
}
