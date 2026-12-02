import { fail, handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminDeleteContent, adminGetContent, adminUpdateContent } from "@/services/movie.service";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/content/:id — full tree (assets, seasons, episodes). */
export async function GET(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminGetContent(id));
  });
}

/** PATCH /api/admin/content/:id — edit fields, genres, publish state. */
export async function PATCH(req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body.");
    return runService(() => adminUpdateContent(id, body));
  });
}

/** DELETE /api/admin/content/:id — removes content + children (cascade). */
export async function DELETE(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminDeleteContent(id));
  });
}
