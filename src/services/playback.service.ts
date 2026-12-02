import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { signPlaybackToken } from "@/lib/mux";
import type { PlaybackErrorCode, PlaybackSession } from "@/types";
import { checkPlaybackIdWithMux } from "@/lib/mux";
import type { VideoAsset } from "@prisma/client";

/**
 * Playback service — the single place that turns a video asset into a
 * playable session. Enforces, server-side:
 *   1. authenticated, active user (caller checks + user record passed in)
 *   2. content publication status (admins may preview drafts)
 *   3. a configured playback ID on the asset
 *   4. short-lived signed Mux playback tokens (RS256 JWT, kid header)
 */
export type PlaybackFailure = {
  code: PlaybackErrorCode;
  message: string;
  httpStatus: number;
};

export type PlaybackResult =
  | { ok: true; session: PlaybackSession }
  | { ok: false; failure: PlaybackFailure };

const failure = (code: PlaybackErrorCode, message: string, httpStatus: number): PlaybackFailure => ({
  code,
  message,
  httpStatus,
});

export async function createPlaybackSession(
  user: { id: string; role: string },
  videoAssetId: string
): Promise<PlaybackResult> {
  const asset = await db.videoAsset.findUnique({
    where: { id: videoAssetId },
    include: {
      content: true,
      episode: { include: { content: true, season: true } },
    },
  });
  if (!asset) {
    return { ok: false, failure: failure("NOT_FOUND", "This video does not exist.", 404) };
  }

  const content = asset.content ?? asset.episode?.content;
  if (!content) {
    return { ok: false, failure: failure("NOT_FOUND", "This video is not attached to any title.", 404) };
  }

  if (content.status !== "PUBLISHED" && user.role !== "ADMIN") {
    return {
      ok: false,
      failure: failure("UNPUBLISHED", "This title is not published yet.", 403),
    };
  }

  if (asset.episode && !asset.episode.published && user.role !== "ADMIN") {
    return {
      ok: false,
      failure: failure("UNPUBLISHED", "This episode is not published yet.", 403),
    };
  }

  if (!asset.muxPlaybackId) {
    return {
      ok: false,
      failure: failure("NO_SOURCE", "No video source is configured for this title yet.", 404),
    };
  }

  const env = getEnv();
  try {
    const signed = asset.playbackPolicy === "PUBLIC"
      ? null
      : await signPlaybackToken(asset.muxPlaybackId, env.PLAYBACK_TOKEN_TTL_SECONDS);
    const episode = asset.episode;
    const title = episode
      ? `${content.title} — S${String(episode.season.seasonNumber).padStart(2, "0")} E${String(
          episode.episodeNumber
        ).padStart(2, "0")} · ${episode.title}`
      : content.title;

    const progress = await db.watchProgress.findUnique({
      where: { userId_videoAssetId: { userId: user.id, videoAssetId: asset.id } },
      select: { positionSec: true, completed: true },
    });

    return {
      ok: true,
      session: {
        videoAssetId: asset.id,
        contentId: content.id,
        episodeId: episode?.id ?? null,
        playbackId: asset.muxPlaybackId,
        playbackToken: signed?.token ?? null,
        expiresAt: signed?.expiresAt.toISOString() ?? null,
        title,
        posterUrl: episode?.posterUrl ?? content.posterUrl,
        resumePositionSec:
          progress && !progress.completed && progress.positionSec > 5 ? progress.positionSec : null,
      },
    };
  } catch (e) {
    if (e instanceof Error && e.message === "SIGNING_NOT_CONFIGURED") {
      return {
        ok: false,
        failure: failure(
          "SIGNING_NOT_CONFIGURED",
          "Signed playback is not configured yet. Set MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY_BASE64 on the server.",
          503
        ),
      };
    }
    console.error("[playback] token signing failed:", e);
    return {
      ok: false,
      failure: failure("SIGNING_NOT_CONFIGURED", "Could not create a playback token. Try again later.", 500),
    };
  }
}

/**
 * Validate a stored asset against the Mux API and persist the result.
 * Works best when MUX_TOKEN_ID / MUX_TOKEN_SECRET are configured.
 */
export async function verifyVideoAsset(asset: VideoAsset) {
  const check = await checkPlaybackIdWithMux(asset.muxPlaybackId, asset.muxAssetId);
  const updated = await db.videoAsset.update({
    where: { id: asset.id },
    data: {
      status: check.status,
      statusMessage: check.message,
      ...(check.muxAssetId ? { muxAssetId: check.muxAssetId } : {}),
      ...(check.durationSec && check.durationSec > 0 && !asset.durationSec
        ? { durationSec: check.durationSec }
        : {}),
    },
  });
  return updated;
}
