import { db } from "@/lib/db";
import { ok, fail, handleRoute } from "@/lib/api";
import { requireApiUser, isResponse } from "@/lib/permissions";
import { getMyListCards } from "@/services/movie.service";
import { z } from "zod";

/** GET /api/my-list — the signed-in user's saved titles. */
export async function GET() {
  return handleRoute(async () => {
    const user = await requireApiUser();
    if (isResponse(user)) return user;
    const cards = await getMyListCards(user.id);
    return ok({ cards });
  });
}

const toggleSchema = z.object({ contentId: z.string().cuid() });

/**
 * POST /api/my-list { contentId } — toggle a title in My List.
 * Users can only add PUBLISHED titles.
 */
export async function POST(req: Request) {
  return handleRoute(async () => {
    const user = await requireApiUser();
    if (isResponse(user)) return user;

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail("Invalid request body.");
    }
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid content id.");

    const content = await db.content.findUnique({ where: { id: parsed.data.contentId } });
    if (!content || (content.status !== "PUBLISHED" && user.role !== "ADMIN")) {
      return fail("This title is not available.", 404);
    }

    const existing = await db.favorite.findUnique({
      where: { userId_contentId: { userId: user.id, contentId: parsed.data.contentId } },
    });
    if (existing) {
      await db.favorite.delete({ where: { id: existing.id } });
      return ok({ inList: false });
    }
    await db.favorite.create({
      data: { userId: user.id, contentId: parsed.data.contentId },
    });
    return ok({ inList: true });
  });
}
