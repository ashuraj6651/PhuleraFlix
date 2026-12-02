import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminListUsers } from "@/services/user.service";

/** GET /api/admin/users — user list for the dashboard. */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    return runService(() => adminListUsers());
  });
}
