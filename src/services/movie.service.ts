import { db } from "@/lib/db";
import type { ContentCardData, ContinueWatchingItem, ContentDetail } from "@/types";
import type { Content, Episode, Season, VideoAsset } from "@prisma/client";
import {
  contentCreateSchema,
  contentUpdateSchema,
  episodeCreateSchema,
  episodeUpdateSchema,
  seasonCreateSchema,
  seasonUpdateSchema,
  videoAssetCreateSchema,
  videoAssetUpdateSchema,
} from "@/lib/validations/content";
import { z } from "zod";

/**
 * Catalog service — everything about content, seasons, episodes and video
 * assets. User-facing queries only ever return PUBLISHED content; admin
 * functions operate on the full catalog.
 */

const cardInclude = {
  genres: { include: { genre: true } },
  videoAssets: { select: { id: true, muxPlaybackId: true, status: true } },
} as const;

type ContentWithCardData = Content & {
  genres: { genre: { name: string } }[];
  videoAssets: { id: string; muxPlaybackId: string; status: string }[];
};

export function mapCard(content: ContentWithCardData): ContentCardData {
  return {
    id: content.id,
    title: content.title,
    type: content.type === "SERIES" ? "SERIES" : "MOVIE",
    posterUrl: content.posterUrl,
    backdropUrl: content.backdropUrl,
    releaseYear: content.releaseYear,
    durationSec: content.durationSec,
    genres: content.genres.map((g) => g.genre.name),
    watchable: content.videoAssets.some((a) => a.muxPlaybackId.length > 0),
  };
}

export async function listPublishedCards(opts: {
  type?: "MOVIE" | "SERIES";
  q?: string;
  genre?: string;
  limit?: number;
}): Promise<ContentCardData[]> {
  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (opts.type) where.type = opts.type;
  if (opts.q?.trim()) where.searchTitle = { contains: opts.q.trim().toLowerCase() };
  if (opts.genre?.trim()) {
    where.genres = { some: { genre: { name: opts.genre.trim() } } };
  }

  const rows = await db.content.findMany({
    where,
    include: cardInclude,
    orderBy: { createdAt: "desc" },
    take: opts.limit ?? 60,
  });
  return rows.map(mapCard);
}

export async function listPublishedGenres(): Promise<string[]> {
  const genres = await db.genre.findMany({
    where: { contents: { some: { content: { status: "PUBLISHED" } } } },
    orderBy: { name: "asc" },
  });
  return genres.map((g) => g.name);
}

// ---------------------------------------------------------------------------
// Homepage
// ---------------------------------------------------------------------------

export type HeroItemData = ContentCardData & { description: string | null; watchUrl: string | null };

export type HomepageData = {
  featured: HeroItemData[];
  recentlyAdded: ContentCardData[];
  continueWatching: ContinueWatchingItem[];
  myList: ContentCardData[];
  movies: ContentCardData[];
  series: ContentCardData[];
};

export async function getHomepageData(userId: string): Promise<HomepageData> {
  const [featuredRows, recentlyAdded, movies, series] = await Promise.all([
    db.content.findMany({
      where: { status: "PUBLISHED", type: "SERIES" },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      take: 1,
      include: cardInclude,
    }),
    listPublishedCards({ limit: 12 }),
    listPublishedCards({ type: "MOVIE", limit: 12 }),
    listPublishedCards({ type: "SERIES", limit: 12 }),
  ]);

  const [continueWatching, myList] = await Promise.all([
    getContinueWatching(userId, 10),
    getMyListCards(userId, 12),
  ]);

  // Featured hero entries deep-link to their first watchable asset.
  const featured: HeroItemData[] = [];
  for (const row of featuredRows) {
    const target = await resolveWatchTarget({ id: userId, role: "ADMIN" }, row.id, null);
    const card = mapCard(row);
    featured.push({
      ...card,
      description: row.description,
      watchUrl: target.ok
        ? target.target.episode
          ? `/watch/${row.id}?ep=${target.target.episode.id}`
          : `/watch/${row.id}`
        : null,
    });
  }

  return {
    featured,
    recentlyAdded,
    continueWatching,
    myList,
    movies,
    series,
  };
}

// ---------------------------------------------------------------------------
// Continue watching / My list
// ---------------------------------------------------------------------------

export async function getContinueWatching(
  userId: string,
  limit = 10
): Promise<ContinueWatchingItem[]> {
  const rows = await db.watchProgress.findMany({
    where: {
      userId,
      completed: false,
      positionSec: { gte: 5 },
    },
    orderBy: { updatedAt: "desc" },
    take: limit * 3,
    include: {
      videoAsset: {
        include: {
          content: true,
          episode: { include: { content: true, season: true } },
        },
      },
    },
  });

  const seen = new Set<string>();
  const items: ContinueWatchingItem[] = [];
  for (const row of rows) {
    const asset = row.videoAsset;
    const content = asset.content ?? asset.episode?.content;
    if (!content || content.status !== "PUBLISHED") continue;
    if (seen.has(content.id)) continue;
    seen.add(content.id);

    const episode = asset.episode;
    const s = episode?.season.seasonNumber;
    const e = episode?.episodeNumber;
    const episodeLabel = episode
      ? `S${String(s ?? 1).padStart(2, "0")} · E${String(e ?? 1).padStart(2, "0")} ${episode.title}`
      : null;

    const params = new URLSearchParams();
    if (episode) params.set("ep", episode.id);
    if (row.positionSec > 5) params.set("t", String(Math.floor(row.positionSec)));

    items.push({
      contentId: content.id,
      contentTitle: content.title,
      contentType: content.type === "SERIES" ? "SERIES" : "MOVIE",
      posterUrl: episode?.posterUrl ?? content.posterUrl,
      backdropUrl: content.backdropUrl,
      episodeId: episode?.id ?? null,
      episodeLabel,
      positionSec: row.positionSec,
      durationSec: row.durationSec ?? episode?.durationSec ?? content.durationSec ?? null,
      percent:
        row.durationSec && row.durationSec > 0
          ? Math.min(100, Math.round((row.positionSec / row.durationSec) * 100))
          : 0,
      updatedAt: row.updatedAt.toISOString(),
      watchUrl: `/watch/${content.id}${params.size ? `?${params.toString()}` : ""}`,
    });
    if (items.length >= limit) break;
  }
  return items;
}

export async function getMyListCards(userId: string, limit = 60): Promise<ContentCardData[]> {
  const favorites = await db.favorite.findMany({
    where: { userId, content: { status: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { content: { include: cardInclude } },
  });
  return favorites.map((f) => mapCard(f.content));
}

export async function isFavorite(userId: string, contentId: string): Promise<boolean> {
  const fav = await db.favorite.findUnique({
    where: { userId_contentId: { userId, contentId } },
    select: { id: true },
  });
  return Boolean(fav);
}

// ---------------------------------------------------------------------------
// Title detail + watch target resolution
// ---------------------------------------------------------------------------

export type ContentWithRelations = Content & {
  genres: { genre: { name: string } }[];
  videoAssets: VideoAsset[];
  seasons: (Season & { episodes: (Episode & { videoAssets: VideoAsset[] })[] })[];
};

export type WatchTarget = {
  content: ContentWithRelations;
  episode: (Episode & { videoAssets: VideoAsset[] }) | null;
  season: Season | null;
  asset: VideoAsset;
  resumePositionSec: number | null;
};

export type WatchTargetError = "NOT_FOUND" | "UNPUBLISHED" | "NO_SOURCE";

export async function resolveWatchTarget(
  user: { id: string; role: string },
  contentId: string,
  episodeId?: string | null
): Promise<{ ok: true; target: WatchTarget } | { ok: false; error: WatchTargetError }> {
  const content: ContentWithRelations | null = await db.content.findUnique({
    where: { id: contentId },
    include: {
      genres: { include: { genre: true } },
      videoAssets: true,
      seasons: {
        orderBy: { seasonNumber: "asc" },
        include: { episodes: { orderBy: { episodeNumber: "asc" }, include: { videoAssets: true } } },
      },
    },
  });
  if (!content) return { ok: false, error: "NOT_FOUND" };
  if (content.status !== "PUBLISHED" && user.role !== "ADMIN") {
    return { ok: false, error: "UNPUBLISHED" };
  }

  let episode: (Episode & { videoAssets: VideoAsset[] }) | null = null;
  let season: Season | null = null;
  let asset: VideoAsset | null = null;

  if (content.type === "SERIES") {
    for (const s of content.seasons) {
      const found = episodeId
        ? s.episodes.find((e) => e.id === episodeId && (e.published || user.role === "ADMIN"))
        : s.episodes.find((e) => (e.published || user.role === "ADMIN") && pickAsset(e.videoAssets) !== null);
      if (found) {
        season = s;
        episode = found;
        break;
      }
    }
    if (!episode) return { ok: false, error: "NOT_FOUND" };
    asset = pickAsset(episode.videoAssets);
  } else {
    asset = pickAsset(content.videoAssets);
  }

  if (!asset) return { ok: false, error: "NO_SOURCE" };

  const progress = await db.watchProgress.findUnique({
    where: { userId_videoAssetId: { userId: user.id, videoAssetId: asset.id } },
    select: { positionSec: true, completed: true },
  });

  return {
    ok: true,
    target: {
      content,
      episode,
      season,
      asset,
      resumePositionSec:
        progress && !progress.completed && progress.positionSec > 5 ? progress.positionSec : null,
    },
  };
}

function pickAsset(assets: VideoAsset[]): VideoAsset | null {
  const withSource = assets.filter((a) => a.muxPlaybackId && a.muxPlaybackId.length > 0);
  if (withSource.length === 0) return null;
  return withSource.find((a) => a.isPrimary) ?? withSource[0];
}

export async function getContentDetail(
  user: { id: string; role: string },
  contentId: string
): Promise<ContentDetail | null> {
  const content = await db.content.findUnique({
    where: { id: contentId },
    include: {
      genres: { include: { genre: true } },
      videoAssets: { orderBy: { createdAt: "asc" } },
      seasons: {
        orderBy: { seasonNumber: "asc" },
        include: {
          episodes: {
            orderBy: { episodeNumber: "asc" },
            include: { videoAssets: { orderBy: { createdAt: "asc" } } },
          },
        },
      },
    },
  });
  if (!content) return null;
  if (content.status !== "PUBLISHED" && user.role !== "ADMIN") return null;

  const target = await resolveWatchTarget(user, contentId, null);
  const watchUrl = target.ok ? `/watch/${contentId}` : null;

  // For series, deep-link to the first available episode.
  let url = watchUrl;
  if (target.ok && content.type === "SERIES") {
    if (target.target.episode) {
      url = `/watch/${contentId}?ep=${target.target.episode.id}`;
    }
  }

  let resumeUrl: string | null = null;
  let positionSec = 0;
  if (target.ok && target.target.resumePositionSec && target.target.resumePositionSec > 5) {
    positionSec = target.target.resumePositionSec;
    const params = new URLSearchParams();
    if (target.target.episode) params.set("ep", target.target.episode.id);
    params.set("t", String(Math.floor(target.target.resumePositionSec)));
    resumeUrl = `/watch/${contentId}?${params.toString()}`;
  }

  if (content.type === "SERIES") {
    const progress = await db.watchProgress.findFirst({
      where: {
        userId: user.id,
        completed: false,
        positionSec: { gte: 5 },
        episode: { contentId, published: true },
      },
      orderBy: { updatedAt: "desc" },
      select: { positionSec: true, episodeId: true },
    });
    if (progress?.episodeId) {
      positionSec = progress.positionSec;
      resumeUrl = `/watch/${contentId}?ep=${progress.episodeId}&t=${Math.floor(progress.positionSec)}`;
    }
  }

  return {
    content,
    genres: content.genres.map((g) => g.genre.name),
    movieAssets: content.videoAssets,
    seasons: content.seasons.map((season) => ({
      ...season,
      episodes: user.role === "ADMIN" ? season.episodes : season.episodes.filter((episode) => episode.published),
    })),
    watch: { url, resumeUrl, positionSec },
  };
}

// ---------------------------------------------------------------------------
// Admin — content CRUD
// ---------------------------------------------------------------------------

async function connectGenres(names: string[]) {
  return names.map((name) => ({
    genre: { connectOrCreate: { where: { name }, create: { name } } },
  }));
}

export type Parsed<T extends z.ZodType> = { ok: true; data: z.output<T> } | { ok: false; message: string };

export function parseBody<T extends z.ZodType>(schema: T, body: unknown): Parsed<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const msg = result.error.issues
      .map((i) => `${i.path.join(".") || "field"}: ${i.message}`)
      .join("; ");
    return { ok: false, message: msg };
  }
  return { ok: true, data: result.data };
}

export async function adminCreateContent(body: unknown) {
  const parsed = parseBody(contentCreateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const input = parsed.data;

  const created = await db.content.create({
    data: {
      title: input.title,
      searchTitle: input.title.toLowerCase(),
      description: input.description,
      type: input.type,
      posterUrl: input.posterUrl,
      backdropUrl: input.backdropUrl,
      releaseYear: input.releaseYear,
      language: input.language || null,
      durationSec: input.durationSec,
      status: input.status,
      featured: input.featured,
      publishedAt: input.status === "PUBLISHED" ? new Date() : null,
      genres: { create: await connectGenres(input.genres) },
    },
    include: { genres: { include: { genre: true } } },
  });
  return created;
}

export async function adminUpdateContent(id: string, body: unknown) {
  const parsed = parseBody(contentUpdateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const input = parsed.data;

  const existing = await db.content.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Content not found.");

  const data: Record<string, unknown> = {};
  if (input.title !== undefined) {
    data.title = input.title;
    data.searchTitle = input.title.toLowerCase();
  }
  if (input.description !== undefined) data.description = input.description;
  if (input.type !== undefined) data.type = input.type;
  if (input.posterUrl !== undefined) data.posterUrl = input.posterUrl;
  if (input.backdropUrl !== undefined) data.backdropUrl = input.backdropUrl;
  if (input.releaseYear !== undefined) data.releaseYear = input.releaseYear;
  if (input.language !== undefined) data.language = input.language || null;
  if (input.durationSec !== undefined) data.durationSec = input.durationSec;
  if (input.featured !== undefined) data.featured = input.featured;
  if (input.status !== undefined) {
    data.status = input.status;
    if (input.status === "PUBLISHED" && !existing.publishedAt) {
      data.publishedAt = new Date();
    }
  }

  const updated = await db.$transaction(async (tx) => {
    if (input.genres !== undefined) {
      await tx.contentGenre.deleteMany({ where: { contentId: id } });
    }
    return tx.content.update({
      where: { id },
      data: {
        ...data,
        ...(input.genres !== undefined ? { genres: { create: await connectGenres(input.genres) } } : {}),
      },
      include: { genres: { include: { genre: true } } },
    });
  });
  return updated;
}

export async function adminDeleteContent(id: string) {
  const existing = await db.content.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Content not found.");
  await db.content.delete({ where: { id } });
}

export async function adminListContents(opts: { q?: string; type?: string; status?: string }) {
  const where: Record<string, unknown> = {};
  if (opts.q?.trim()) where.searchTitle = { contains: opts.q.trim().toLowerCase() };
  if (opts.type === "MOVIE" || opts.type === "SERIES") where.type = opts.type;
  if (opts.status === "DRAFT" || opts.status === "PUBLISHED") where.status = opts.status;

  const rows = await db.content.findMany({
    where,
    include: {
      genres: { include: { genre: true } },
      videoAssets: { select: { id: true, status: true } },
      seasons: { select: { id: true, _count: { select: { episodes: true } } } },
      _count: { select: { favorites: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows;
}

export async function adminGetContent(id: string) {
  const row = await db.content.findUnique({
    where: { id },
    include: {
      genres: { include: { genre: true } },
      videoAssets: { orderBy: { createdAt: "asc" } },
      seasons: {
        orderBy: { seasonNumber: "asc" },
        include: {
          episodes: {
            orderBy: { episodeNumber: "asc" },
            include: { videoAssets: { orderBy: { createdAt: "asc" } } },
          },
        },
      },
    },
  });
  if (!row) throw new NotFoundError("Content not found.");
  return row;
}

// ---------------------------------------------------------------------------
// Admin — seasons & episodes
// ---------------------------------------------------------------------------

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

export async function adminCreateSeason(contentId: string, body: unknown) {
  const parsed = parseBody(seasonCreateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  try {
    return await db.season.create({
      data: {
        contentId,
        seasonNumber: parsed.data.seasonNumber,
        title: parsed.data.title || null,
        description: parsed.data.description || null,
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new ValidationError(`Season ${parsed.data.seasonNumber} already exists for this title.`);
    }
    throw e;
  }
}

export async function adminUpdateSeason(id: string, body: unknown) {
  const parsed = parseBody(seasonUpdateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  try {
    return await db.season.update({
      where: { id },
      data: {
        ...(parsed.data.seasonNumber !== undefined ? { seasonNumber: parsed.data.seasonNumber } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ValidationError("A season with that number already exists.");
    throw e;
  }
}

export async function adminDeleteSeason(id: string) {
  await db.season.delete({ where: { id } });
}

export async function adminCreateEpisode(seasonId: string, body: unknown) {
  const parsed = parseBody(episodeCreateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const season = await db.season.findUnique({ where: { id: seasonId } });
  if (!season) throw new NotFoundError("Season not found.");
  try {
    return await db.episode.create({
      data: {
        seasonId,
        contentId: season.contentId,
        episodeNumber: parsed.data.episodeNumber,
        title: parsed.data.title,
        description: parsed.data.description || null,
        durationSec: parsed.data.durationSec,
        posterUrl: parsed.data.posterUrl,
        published: parsed.data.published,
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw new ValidationError(`Episode ${parsed.data.episodeNumber} already exists in this season.`);
    }
    throw e;
  }
}

export async function adminUpdateEpisode(id: string, body: unknown) {
  const parsed = parseBody(episodeUpdateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  try {
    return await db.episode.update({
      where: { id },
      data: {
        ...(parsed.data.episodeNumber !== undefined ? { episodeNumber: parsed.data.episodeNumber } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.durationSec !== undefined ? { durationSec: parsed.data.durationSec } : {}),
        ...(parsed.data.posterUrl !== undefined ? { posterUrl: parsed.data.posterUrl } : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ValidationError("An episode with that number already exists.");
    throw e;
  }
}

export async function adminDeleteEpisode(id: string) {
  await db.episode.delete({ where: { id } });
}

// ---------------------------------------------------------------------------
// Admin — video assets (existing Mux assets, entered by playback ID)
// ---------------------------------------------------------------------------

export async function adminCreateVideoAsset(body: unknown) {
  const parsed = parseBody(videoAssetCreateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const input = parsed.data;

  if (input.contentId) {
    const content = await db.content.findUnique({ where: { id: input.contentId } });
    if (!content) throw new NotFoundError("Content not found.");
  }
  if (input.episodeId) {
    const episode = await db.episode.findUnique({ where: { id: input.episodeId } });
    if (!episode) throw new NotFoundError("Episode not found.");
  }

  // Keep a single primary asset per movie.
  if (input.isPrimary && input.contentId) {
    await db.videoAsset.updateMany({ where: { contentId: input.contentId }, data: { isPrimary: false } });
  }

  const asset = await db.videoAsset.create({
    data: {
      label: input.label || null,
      muxPlaybackId: input.muxPlaybackId,
      muxAssetId: input.muxAssetId,
      status: input.status,
      isPrimary: input.isPrimary,
      playbackPolicy: input.playbackPolicy,
      durationSec: input.durationSec,
      contentId: input.contentId ?? null,
      episodeId: input.episodeId ?? null,
    },
  });

  // First asset for a movie becomes primary automatically.
  if (input.contentId && !input.isPrimary) {
    const count = await db.videoAsset.count({ where: { contentId: input.contentId } });
    if (count === 1) {
      return db.videoAsset.update({ where: { id: asset.id }, data: { isPrimary: true } });
    }
  }
  return asset;
}

export async function adminUpdateVideoAsset(id: string, body: unknown) {
  const parsed = parseBody(videoAssetUpdateSchema, body);
  if (!parsed.ok) throw new ValidationError(parsed.message);
  const input = parsed.data;

  const existing = await db.videoAsset.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Video asset not found.");

  // Swapping the playback ID invalidates any previous verification.
  const playbackChanged =
    input.muxPlaybackId !== undefined && input.muxPlaybackId !== existing.muxPlaybackId;

  if (input.isPrimary && existing.contentId) {
    await db.videoAsset.updateMany({
      where: { contentId: existing.contentId, id: { not: id } },
      data: { isPrimary: false },
    });
  }

  return db.videoAsset.update({
    where: { id },
    data: {
      ...(input.label !== undefined ? { label: input.label } : {}),
      ...(input.muxPlaybackId !== undefined ? { muxPlaybackId: input.muxPlaybackId } : {}),
      ...(input.muxAssetId !== undefined ? { muxAssetId: input.muxAssetId } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.isPrimary !== undefined ? { isPrimary: input.isPrimary } : {}),
      ...(input.playbackPolicy !== undefined ? { playbackPolicy: input.playbackPolicy } : {}),
      ...(input.durationSec !== undefined ? { durationSec: input.durationSec } : {}),
      ...(playbackChanged ? { status: input.status ?? "UNVERIFIED", statusMessage: null } : {}),
    },
  });
}

export async function adminDeleteVideoAsset(id: string) {
  await db.videoAsset.delete({ where: { id } });
}

export async function adminListVideoAssets() {
  return db.videoAsset.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      content: { select: { id: true, title: true, type: true, status: true } },
      episode: {
        select: {
          id: true,
          title: true,
          episodeNumber: true,
          season: { select: { seasonNumber: true, contentId: true, content: { select: { title: true } } } },
        },
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Errors shared with the API layer
// ---------------------------------------------------------------------------

export class ValidationError extends Error {}
export class NotFoundError extends Error {
  constructor(message = "Not found.") {
    super(message);
  }
}
