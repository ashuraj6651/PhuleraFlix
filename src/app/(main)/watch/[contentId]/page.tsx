import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clapperboard, KeyRound, PlayCircle } from "lucide-react";
import { requirePageUser } from "@/lib/permissions";
import { resolveWatchTarget } from "@/services/movie.service";
import { createPlaybackSession } from "@/services/playback.service";
import { WatchPlayer } from "@/components/player/watch-player";
import { Button } from "@/components/ui/button";
import { formatEpisodeLabel } from "@/types";

export const dynamic = "force-dynamic";

type Params = Promise<{ contentId: string }>;
type SearchParams = Promise<{ ep?: string; t?: string }>;

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const user = await requirePageUser();
  const { contentId } = await params;
  const { ep, t } = await searchParams;

  const target = await resolveWatchTarget(user, contentId, ep ?? null);

  if (!target.ok) {
    if (target.error === "NOT_FOUND") notFound();
    return (
      <StatusPanel
        icon={<Clapperboard className="h-8 w-8 text-primary" />}
        title={target.error === "UNPUBLISHED" ? "Not published yet" : "No video yet"}
        message={
          target.error === "UNPUBLISHED"
            ? "This title hasn't been published by the owner. Check back soon."
            : "The owner hasn't registered a Mux playback ID for this title yet, so there's nothing to stream here right now."
        }
      />
    );
  }

  const session = await createPlaybackSession(user, target.target.asset.id);
  if (!session.ok) {
    return (
      <StatusPanel
        icon={<KeyRound className="h-8 w-8 text-primary" />}
        title="Playback unavailable"
        message={
          session.failure.code === "SIGNING_NOT_CONFIGURED"
            ? user.role === "ADMIN"
              ? "Signed playback is not configured. Set MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY_BASE64 (Base64-encoded RSA private key) on the server, then restart."
              : "Secure playback tokens can't be issued right now. Please try again later."
            : session.failure.message
        }
      />
    );
  }

  // Up next: remaining episodes in the same season.
  const seasonEpisodes = target.target.season
    ? target.target.content.seasons.find((season) => season.id === target.target.season?.id)?.episodes
        .filter((episode) => (episode.published || user.role === "ADMIN") && episode.videoAssets.length > 0) ?? []
    : [];
  const seasonEpisodeIndex = target.target.episode
    ? seasonEpisodes.findIndex((episode) => episode.id === target.target.episode?.id)
    : -1;
  const upNext = target.target.episode
    ? seasonEpisodes
        .slice(seasonEpisodeIndex + 1)
        .slice(0, 8)
        .map((e) => ({
          id: e.id,
          label: formatEpisodeLabel(target.target.season?.seasonNumber, e.episodeNumber),
          title: e.title,
          watchUrl: `/watch/${contentId}?ep=${e.id}`,
        }))
    : [];

  const episodeOrder = target.target.content.seasons.flatMap((season) =>
    season.episodes
      .filter((episode) => episode.videoAssets.length > 0)
      .map((episode) => ({ ...episode, seasonNumber: season.seasonNumber }))
  )
    .filter((episode) => episode.published || user.role === "ADMIN");
  const currentEpisodeIndex = target.target.episode
    ? episodeOrder.findIndex((episode) => episode.id === target.target.episode?.id)
    : -1;
  const previous = currentEpisodeIndex > 0 ? episodeOrder[currentEpisodeIndex - 1] : null;
  const previousEpisode = previous ? {
    id: previous.id,
    label: formatEpisodeLabel(previous.seasonNumber, previous.episodeNumber),
    title: previous.title,
    watchUrl: `/watch/${contentId}?ep=${previous.id}`,
  } : undefined;

  const explicitStart = Number(t) > 0 ? Number(t) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-4 px-0 py-0 sm:px-6 sm:py-6">
      <WatchPlayer
        session={session.session}
        startTime={explicitStart ?? session.session.resumePositionSec ?? 0}
        backHref={`/title/${contentId}`}
        backLabel={target.target.content.title}
        upNext={upNext}
        previousEpisode={previousEpisode}
        adminOwned={user.role === "ADMIN" && target.target.content.status !== "PUBLISHED"}
      />
    </div>
  );
}

function StatusPanel({
  icon,
  title,
  message,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15">{icon}</div>
      <h1 className="mt-6 text-xl font-extrabold sm:text-2xl">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{message}</p>
      <Link href="/" className="mt-8">
        <Button variant="secondary" className="gap-2 rounded-full">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Button>
      </Link>
    </div>
  );
}
