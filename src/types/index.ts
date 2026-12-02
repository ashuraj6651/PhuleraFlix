import type { Content, Episode, Season, VideoAsset } from "@prisma/client";

export type Role = "ADMIN" | "USER";

/** Standard JSON envelope used by all /api routes. */
export type ApiResponse<T> = { ok: true; data: T } | { ok: false; error: string; code?: string };

/** Card shown in rails/grids on the homepage, browse and my-list pages. */
export type ContentCardData = {
  id: string;
  title: string;
  type: "MOVIE" | "SERIES";
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  durationSec: number | null;
  genres: string[];
  watchable: boolean;
};

export type ContinueWatchingItem = {
  contentId: string;
  contentTitle: string;
  contentType: "MOVIE" | "SERIES";
  posterUrl: string | null;
  backdropUrl: string | null;
  episodeId: string | null;
  episodeLabel: string | null;
  positionSec: number;
  durationSec: number | null;
  percent: number;
  updatedAt: string;
  watchUrl: string;
};

export type PlaybackErrorCode =
  | "NOT_FOUND"
  | "UNPUBLISHED"
  | "NO_SOURCE"
  | "SIGNING_NOT_CONFIGURED";

export type PlaybackSession = {
  videoAssetId: string;
  contentId: string;
  episodeId: string | null;
  playbackId: string;
  playbackToken: string | null;
  expiresAt: string | null;
  title: string;
  posterUrl: string | null;
  resumePositionSec: number | null;
};

export type MuxConfigReportView = {
  apiConfigured: boolean;
  signingConfigured: boolean;
  signingKeyId: string | null;
  apiPingOk: boolean;
  apiPingMessage: string;
  tokenTtlSeconds: number;
};

/** Full detail payload for the title page. */
export type ContentDetail = {
  content: Content;
  genres: string[];
  movieAssets: VideoAsset[];
  seasons: (Season & { episodes: (Episode & { videoAssets: VideoAsset[] })[] })[];
  watch: {
    url: string | null;
    resumeUrl: string | null;
    positionSec: number;
  };
};

export function formatDuration(sec: number | null | undefined): string {
  if (!sec || sec <= 0) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}

export function formatEpisodeLabel(
  seasonNumber: number | null | undefined,
  episodeNumber: number | null | undefined
): string {
  if (!seasonNumber && !episodeNumber) return "";
  return `S${String(seasonNumber ?? 0).padStart(2, "0")} · E${String(episodeNumber ?? 0).padStart(2, "0")}`;
}
