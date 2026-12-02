import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { getMuxConfigReport } from "@/lib/mux";

/**
 * GET /api/admin/mux — playback configuration report (which env vars are
 * set, API ping result, token TTL). Read-only; never returns secrets.
 */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    return runService(() => getMuxConfigReport());
  });
}
