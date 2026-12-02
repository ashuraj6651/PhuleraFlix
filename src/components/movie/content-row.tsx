"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PosterCard } from "@/components/movie/poster-card";
import { Button } from "@/components/ui/button";
import type { ContentCardData } from "@/types";

type RailItem = ContentCardData & {
  progressPercent?: number;
  progressLabel?: string | null;
  href?: string;
};

export function ContentRow({
  title,
  items,
  emptyHint,
}: {
  title: string;
  items: RailItem[];
  emptyHint?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex items-center justify-between px-1">
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
        <div className="hidden gap-1 sm:flex">
          <Button variant="ghost" size="icon" aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`Scroll ${title} right`} onClick={() => scroll(1)}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
          {emptyHint ?? "Nothing here yet."}
        </p>
      ) : (
        <div
          ref={scroller}
          className="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth pb-2 sm:gap-4"
        >
          {items.map((item) => (
            <PosterCard
              key={`${item.id}-${item.progressLabel ?? ""}`}
              item={item}
              progressPercent={item.progressPercent}
              progressLabel={item.progressLabel}
              href={item.href}
              className="w-[150px] flex-none sm:w-[180px]"
            />
          ))}
        </div>
      )}
    </section>
  );
}
