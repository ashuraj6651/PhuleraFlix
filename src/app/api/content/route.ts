import { ok, handleRoute } from "@/lib/api";
import { listPublishedCards, listPublishedGenres } from "@/services/movie.service";

/**
 * GET /api/content?type=MOVIE&q=stranger&genre=Drama&limit=24
 * Published catalog for client-side search and quick filtering.
 * Only PUBLISHED content is ever returned here.
 */
export async function GET(req: Request) {
  return handleRoute(async () => {
    const params = new URL(req.url).searchParams;
    const type = params.get("type");
    const [cards, genres] = await Promise.all([
      listPublishedCards({
        type: type === "MOVIE" || type === "SERIES" ? type : undefined,
        q: params.get("q") ?? undefined,
        genre: params.get("genre") ?? undefined,
        limit: Math.min(Number(params.get("limit")) || 60, 100),
      }),
      listPublishedGenres(),
    ]);
    return ok({ cards, genres });
  });
}
