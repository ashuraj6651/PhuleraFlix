import { requirePageUser } from "@/lib/permissions";
import { listPublishedCards, listPublishedGenres } from "@/services/movie.service";
import { BrowseFilters } from "@/components/movie/browse-filters";
import { ContentGrid } from "@/components/movie/content-grid";

export const dynamic = "force-dynamic";

export const metadata = { title: "Browse" };

type SearchParams = Promise<{ q?: string; type?: string; genre?: string; focus?: string }>;

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePageUser();
  const { q, type, genre, focus } = await searchParams;

  const safeType = type === "MOVIE" || type === "SERIES" ? type : undefined;
  const [cards, genres] = await Promise.all([
    listPublishedCards({ q, type: safeType, genre }),
    listPublishedGenres(),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Browse</h1>
        <p className="text-sm text-muted-foreground">
          {cards.length} published title{cards.length === 1 ? "" : "s"} — movies and series for invited
          members.
        </p>
      </div>

      <BrowseFilters
        initialQuery={q ?? ""}
        initialType={safeType ?? "ALL"}
        initialGenre={genre ?? "ALL"}
        genres={genres}
        autoFocus={focus === "1"}
      />

      <ContentGrid
        items={cards}
        emptyTitle="No titles match your filters"
        emptyHint="Try a different search term, genre, or clear the filters. New titles appear here as soon as the owner publishes them."
      />
    </div>
  );
}
