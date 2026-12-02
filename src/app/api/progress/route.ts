import { db } from "@/lib/db";
import { ok, fail, handleRoute } from "@/lib/api";
import { requireApiUser, isResponse } from "@/lib/permissions";
import { getContinueWatching } from "@/services/movie.service";
import { z } from "zod";

/** GET /api/progress — continue-watching rows for the signed-in user. */
export async function GET() {
  return handleRoute(async () => {
    const user = await requireApiUser();
    if (isResponse(user)) return user;
    const items = await getContinueWatching(user.id, 12);
    return ok({ items });
  });
}

const saveSchema = z.object({
  videoAssetId: z.string().cuid(),
  positionSec: z.coerce.number().min(0).max(60 * 60 * 24),
  durationSec: z.coerce.number().min(0).max(60 * 60 * 24).optional().nullable(),
  completed: z.boolean().optional(),
});

/**
 * POST /api/progress { videoAssetId, positionSec, durationSec, completed }
 * Watch progress always references the concrete video asset that was played.
 * Users may only write progress for assets of PUBLISHED content (admins may
 * preview drafts).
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
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid progress payload.");

    const { videoAssetId, positionSec, durationSec, completed } = parsed.data;

    const asset = await db.videoAsset.findUnique({
      where: { id: videoAssetId },
      include: {
        content: { select: { id: true, status: true } },
        episode: { select: { id: true, content: { select: { status: true } } } },
      },
    });
    const contentStatus = asset?.content?.status ?? asset?.episode?.content.status;
    if (!asset || !contentStatus) return fail("Unknown video asset.", 404);
    if (contentStatus !== "PUBLISHED" && user.role !== "ADMIN") {
      return fail("This title is not available.", 404);
    }

    const data = {
      positionSec,
      ...(durationSec !== undefined && durationSec !== null ? { durationSec } : {}),
      ...(completed !== undefined ? { completed } : {}),
    };

    await db.watchProgress.upsert({
      where: { userId_videoAssetId: { userId: user.id, videoAssetId } },
      create: {
        userId: user.id,
        videoAssetId,
        episodeId: asset.episode?.id ?? null,
        positionSec,
        ...(durationSec !== undefined && durationSec !== null ? { durationSec } : {}),
        ...(completed !== undefined ? { completed } : {}),
      },
      update: data,
    });

    return ok({ saved: true });
  });
}
