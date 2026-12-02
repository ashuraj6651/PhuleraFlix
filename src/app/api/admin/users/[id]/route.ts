import { fail, handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminDeleteUser, adminUpdateUser } from "@/services/user.service";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/admin/users/:id { status?, role?, name? } — manage a user. */
export async function PATCH(req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    if (!body) return fail("Invalid request body.");
    return runService(() => adminUpdateUser(id, guard.id, body));
  });
}

/** DELETE /api/admin/users/:id — delete a user and their data (cascade). */
export async function DELETE(_req: Request, ctx: Ctx) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const { id } = await ctx.params;
    return runService(() => adminDeleteUser(id, guard.id));
  });
}
