import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, Clock, Film, Pencil, Play, Tv } from "lucide-react";
import { requirePageUser } from "@/lib/permissions";
import { getContentDetail, isFavorite } from "@/services/movie.service";
import { FavoriteButton } from "@/components/movie/favorite-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration, formatEpisodeLabel } from "@/types";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function TitlePage({ params }: { params: Params }) {
  const user = await requirePageUser();
  const { id } = await params;
  const detail = await getContentDetail(user, id);
  if (!detail) notFound();

  const { content, genres, seasons, watch } = detail;
  const inList = await isFavorite(user.id, content.id);
  const isSeries = content.type === "SERIES";

  return (
    <div className="pb-16">
      {/* Backdrop banner */}
      <div className="relative h-[38vh] min-h-[260px] w-full overflow-hidden sm:h-[46vh]">
        {content.backdropUrl ? (
           
          <img
            src={content.backdropUrl}
            alt={`${content.title} backdrop`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-secondary to-background" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/20" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="-mt-28 flex flex-col gap-6 sm:flex-row sm:items-end sm:gap-8">
          {/* Poster */}
          <div className="w-48 flex-none overflow-hidden rounded-2xl border border-white/15 bg-card p-1 shadow-[0_18px_60px_rgba(0,0,0,0.45)] ring-1 ring-white/5 sm:w-64">
            <div className="aspect-[2/1] w-full overflow-hidden rounded-xl bg-black/40">
              {content.posterUrl ? (
                 
                <img
                  src={content.posterUrl}
                  alt={`${content.title} poster`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  {isSeries ? <Tv className="h-10 w-10" /> : <Film className="h-10 w-10" />}
                </div>
              )}
            </div>
          </div>

          {/* Meta */}
          <div className="flex-1 space-y-3 pb-1">
            <Badge variant="outline" className="border-primary/40 text-primary">
              {isSeries ? "Series" : "Movie"}
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{content.title}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
              {content.releaseYear && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" /> {content.releaseYear}
                </span>
              )}
              {isSeries && content.language && <span>{content.language}</span>}
              {!isSeries && formatDuration(content.durationSec) && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> {formatDuration(content.durationSec)}
                </span>
              )}
              {isSeries && (
                <span className="inline-flex items-center gap-1.5">
                  <Tv className="h-3.5 w-3.5" /> {seasons.length} season{seasons.length === 1 ? "" : "s"}
                </span>
              )}
              {genres.map((g) => (
                <span key={g} className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs">
                  {g}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {watch.url ? (
            <Link
              href={watch.url}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground transition-transform hover:scale-105"
            >
              <Play className="h-4 w-4 fill-current" /> Watch Now
            </Link>
          ) : (
            <span
              title="No video registered yet — ask the owner to add a Mux playback ID"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-7 text-sm font-bold text-muted-foreground"
            >
              <Play className="h-4 w-4" /> Unavailable yet
            </span>
          )}
          {watch.resumeUrl && watch.resumeUrl !== watch.url && (
            <Link
              href={watch.resumeUrl}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-primary/50 px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
            >
              <Play className="h-4 w-4" /> Resume · {formatDuration(watch.positionSec)}
            </Link>
          )}
          <FavoriteButton contentId={content.id} initial={inList} />
          {user.role === "ADMIN" && (
            <Link href={`/admin/content/${content.id}`} className="ml-auto">
              <Button variant="ghost" className="gap-1.5 text-xs text-muted-foreground">
                <Pencil className="h-3.5 w-3.5" /> Edit in dashboard
              </Button>
            </Link>
          )}
        </div>

        {/* Description */}
        <section className="mt-8 max-w-3xl">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-muted-foreground">
            About
          </h2>
          <p className="text-sm leading-relaxed text-white/85 sm:text-base">{content.description}</p>
        </section>

        {/* Seasons & episodes */}
        {isSeries && (
          <section className="mt-10 space-y-8">
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">Episodes</h2>
            {seasons.length === 0 && (
              <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
                No seasons have been added yet.
              </p>
            )}
            <nav aria-label="Choose a season" className="flex flex-wrap gap-2">
              {seasons.map((season) => <a key={season.id} href={`#season-${season.id}`} className="rounded-full border border-border/70 px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:border-primary/50 hover:text-primary">Season {season.seasonNumber}</a>)}
            </nav>
            {seasons.map((season) => (
              <div id={`season-${season.id}`} key={season.id} className="scroll-mt-24 space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary/90">
                  Season {season.seasonNumber}
                  {season.title && <span className="font-medium normal-case text-muted-foreground">· {season.title}</span>}
                </h3>
                <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-card/60">
                  {season.episodes.map((episode) => (
                    <li key={episode.id} className="flex items-center gap-4 p-3 transition-colors hover:bg-secondary/50 sm:p-4">
                      <div className="h-12 w-20 flex-none overflow-hidden rounded-md bg-secondary sm:h-16 sm:w-28">{episode.posterUrl && <img src={episode.posterUrl} alt={`${episode.title} thumbnail`} className="h-full w-full object-cover" />}</div>
                      <span className="w-8 flex-none text-center text-lg font-extrabold text-primary/80">
                        {episode.episodeNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{episode.title}</p>
                        {episode.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{episode.description}</p>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {[
                            formatEpisodeLabel(season.seasonNumber, episode.episodeNumber),
                            formatDuration(episode.durationSec),
                            episode.videoAssets.length > 0 ? "Ready to stream" : "No video yet",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      {(episode.published || user.role === "ADMIN") && episode.videoAssets.length > 0 && (
                        <Link
                          href={`/watch/${content.id}?ep=${episode.id}`}
                          className="inline-flex h-9 flex-none items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition-transform hover:scale-105"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" /> Watch Episode
                        </Link>
                      )}
                    </li>
                  ))}
                  {season.episodes.length === 0 && (
                    <li className="p-4 text-sm text-muted-foreground">No episodes in this season yet.</li>
                  )}
                </ul>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
