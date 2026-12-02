"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Film, Play, Tv } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatDuration } from "@/types";

type PosterCardItem = {
  id: string;
  title: string;
  type: "MOVIE" | "SERIES";
  posterUrl: string | null;
  backdropUrl?: string | null;
  releaseYear?: number | null;
  durationSec?: number | null;
  genres?: string[];
};

type PosterCardProps = {
  item: PosterCardItem;
  className?: string;
  /** 0–100 — renders a progress bar (continue watching) */
  progressPercent?: number;
  progressLabel?: string | null;
  /** Optional link override (continue watching links straight to the player) */
  href?: string;
};

export function PosterCard({ item, className, progressPercent, progressLabel, href }: PosterCardProps) {
  const [imgError, setImgError] = useState(false);
  const hasPoster = item.posterUrl && !imgError;

  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.03 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className={cn("w-full", className)}
    >
      <Link
        href={href ?? `/title/${item.id}`}
        className="group block overflow-hidden rounded-xl border border-border/60 bg-card shadow-lg focus-visible:outline-2 focus-visible:outline-primary"
        aria-label={`${item.title} details`}
      >
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-secondary">
          {hasPoster ? (
             
            <img
              src={item.posterUrl!}
              alt={`${item.title} poster`}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-secondary to-card text-muted-foreground">
              {item.type === "SERIES" ? (
                <Tv className="h-10 w-10" aria-hidden="true" />
              ) : (
                <Film className="h-10 w-10" aria-hidden="true" />
              )}
              <span className="px-3 text-center text-xs font-medium">{item.title}</span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/95 shadow-xl">
              <Play className="ml-0.5 h-5 w-5 fill-primary-foreground text-primary-foreground" />
            </span>
          </div>

          <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white/90 backdrop-blur">
            {item.type === "SERIES" ? "Series" : "Movie"}
          </span>
        </div>

        <div className="space-y-1 p-3">
          <h3 className="truncate text-sm font-semibold text-foreground">{item.title}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {[
              item.releaseYear,
              item.type === "MOVIE" ? formatDuration(item.durationSec) : null,
              item.genres?.[0],
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {progressPercent !== undefined && progressPercent > 0 && (
            <div className="pt-1.5">
              <div
                className="h-1 w-full overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Watch progress for ${item.title}`}
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, progressPercent)}%` }}
                />
              </div>
              {progressLabel && <p className="mt-1 text-[10px] text-muted-foreground">{progressLabel}</p>}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
