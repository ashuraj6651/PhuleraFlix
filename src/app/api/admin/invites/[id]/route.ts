import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminDeleteInvite } from "@/services/user.service";

/** DELETE /api/admin/invites/:id — revoke an unused invitation. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminDeleteInvite(id));
  });
}
