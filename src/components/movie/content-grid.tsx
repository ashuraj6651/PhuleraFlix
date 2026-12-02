import { PosterCard } from "@/components/movie/poster-card";
import type { ContentCardData } from "@/types";

export function ContentGrid({
  items,
  emptyTitle = "Nothing here yet",
  emptyHint,
}: {
  items: ContentCardData[];
  emptyTitle?: string;
  emptyHint?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border/70 bg-card/40 px-6 py-16 text-center">
        <h3 className="text-lg font-semibold">{emptyTitle}</h3>
        {emptyHint && <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{emptyHint}</p>}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((item) => (
        <PosterCard key={item.id} item={item} />
      ))}
    </div>
  );
}
