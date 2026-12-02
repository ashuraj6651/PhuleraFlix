import { handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { adminCreateInvite, adminListInvites } from "@/services/user.service";

/** GET /api/admin/invites — list all invitations with usage state. */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    return runService(() => adminListInvites());
  });
}

/** POST /api/admin/invites { email?, expiresInDays? } — mint a new invite. */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const body = await req.json().catch(() => ({}));
    return runService(() => adminCreateInvite(guard.id, body));
  });
}
