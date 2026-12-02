import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminCreateContent, adminListContents } from "@/services/movie.service";

/** GET /api/admin/content?q=&type=&status= — full catalog for the dashboard. */
export async function GET(req: Request) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const params = new URL(req.url).searchParams;
    return runService(() =>
      adminListContents({
        q: params.get("q") ?? undefined,
        type: params.get("type") ?? undefined,
        status: params.get("status") ?? undefined,
      })
    );
  });
}

/** POST /api/admin/content — create a title. */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const body = await req.json().catch(() => null);
    return runService(() => adminCreateContent(body));
  });
}
