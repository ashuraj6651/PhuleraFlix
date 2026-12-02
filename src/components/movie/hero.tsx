"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Info, Play } from "lucide-react";
import Link from "next/link";
import { FavoriteButton } from "@/components/movie/favorite-button";
import { Badge } from "@/components/ui/badge";
import { formatDuration, type ContentCardData } from "@/types";

export type HeroItem = ContentCardData & { description: string | null; watchUrl: string | null };

export function Hero({ items }: { items: HeroItem[] }) {
  const [index, setIndex] = useState(0);
  const item = items[index];

  useEffect(() => {
    if (items.length <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % items.length), 9000);
    return () => clearInterval(t);
  }, [items.length]);

  if (!item) return null;

  return (
    <section aria-label="Featured content" className="relative">
      <div className="relative h-[62vh] min-h-[420px] w-full overflow-hidden sm:h-[70vh]">
        {item.backdropUrl ? (
           
          <motion.img
            key={item.id}
            src={item.backdropUrl}
            alt={`${item.title} backdrop`}
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-secondary to-background" />
        )}

        {/* Cinematic gradients */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-background/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/40 to-transparent" />

        <motion.div
          key={`${item.id}-content`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="absolute inset-x-0 bottom-0 mx-auto max-w-7xl px-4 pb-10 sm:px-6 sm:pb-16"
        >
          <Badge variant="outline" className="mb-3 gap-1.5 border-primary/40 text-primary">
            <Play className="h-3 w-3" /> Featured
          </Badge>
          <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight drop-shadow-lg sm:text-5xl lg:text-6xl">
            {item.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {item.releaseYear && <span>{item.releaseYear}</span>}
            {item.type === "MOVIE" && formatDuration(item.durationSec) && (
              <>
                <Dot /> <span>{formatDuration(item.durationSec)}</span>
              </>
            )}
            {item.genres.slice(0, 3).map((g) => (
              <span key={g} className="rounded-full border border-border bg-black/40 px-2.5 py-0.5 text-xs backdrop-blur">
                {g}
              </span>
            ))}
          </div>
          {item.description && (
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 line-clamp-3 sm:text-base">
              {item.description}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {item.watchUrl ? (
              <Link
                href={item.watchUrl}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-transform hover:scale-105"
              >
                <Play className="h-4 w-4 fill-current" /> Watch Now
              </Link>
            ) : (
              <span
                className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-6 text-sm font-bold text-muted-foreground"
                title="No video registered yet"
              >
                <Play className="h-4 w-4" /> Unavailable yet
              </span>
            )}
            <Link
              href={`/title/${item.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/25"
            >
              <Info className="h-4 w-4" /> More Info
            </Link>
            <FavoriteButton contentId={item.id} initial={false} variant="icon" />
          </div>
        </motion.div>

        {items.length > 1 && (
          <div className="absolute right-4 bottom-4 hidden gap-2 sm:flex sm:right-6 sm:bottom-6" role="tablist" aria-label="Featured slides">
            {items.map((it, i) => (
              <button
                key={it.id}
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${it.title}`}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-7 bg-primary" : "w-3 bg-white/30 hover:bg-white/50"}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Dot() {
  return <span aria-hidden="true" className="text-muted-foreground/60">·</span>;
}
