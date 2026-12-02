import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminDeleteEpisode, adminUpdateEpisode } from "@/services/movie.service";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    return runService(() => adminUpdateEpisode(id, body));
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminDeleteEpisode(id));
  });
}
