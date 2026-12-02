import { db } from "@/lib/db";
import { fail, handleRoute, runService } from "@/lib/api";
import { requireApiAdmin, isResponse } from "@/lib/permissions";
import { z } from "zod";

/** GET /api/admin/genres — genre list for the admin forms. */
export async function GET() {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const genres = await db.genre.findMany({ orderBy: { name: "asc" } });
    return runService(async () => genres);
  });
}

const createSchema = z.object({ name: z.string().trim().min(1).max(60) });

/** POST /api/admin/genres { name } — create (or reuse) a genre. */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const guard = await requireApiAdmin();
    if (isResponse(guard)) return guard;
    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail("Genre name is required (max 60 chars).");
    return runService(async () =>
      db.genre.upsert({
        where: { name: parsed.data.name },
        create: { name: parsed.data.name },
        update: {},
      })
    );
  });
}
