import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { getAdminStats } from "@/services/user.service";

/** GET /api/admin/stats — dashboard overview counters + recent activity. */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    return runService(() => getAdminStats());
  });
}
