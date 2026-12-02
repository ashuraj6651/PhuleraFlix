"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookmarkX } from "lucide-react";
import { toast } from "sonner";
import { PosterCard } from "@/components/movie/poster-card";
import { ContentGrid } from "@/components/movie/content-grid";
import { Button } from "@/components/ui/button";
import type { ContentCardData } from "@/types";

export function MyListGrid({ initialCards }: { initialCards: ContentCardData[] }) {
  const [cards, setCards] = useState(initialCards);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  const remove = async (contentId: string) => {
    setBusyId(contentId);
    try {
      const res = await fetch("/api/my-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not remove the title.");
        return;
      }
      setCards((prev) => prev.filter((c) => c.id !== contentId));
      toast.success("Removed from My List");
      startTransition(() => router.refresh());
    } catch {
      toast.error("Network error — try again.");
    } finally {
      setBusyId(null);
    }
  };

  if (cards.length === 0) {
    return (
      <ContentGrid
        items={[]}
        emptyTitle="Your list is empty"
        emptyHint="Tap “Add to My List” on any title to keep it handy here."
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {cards.map((item) => (
        <div key={item.id} className="flex flex-col gap-2">
          <PosterCard item={item} />
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
            onClick={() => remove(item.id)}
            disabled={busyId === item.id}
            aria-label={`Remove ${item.title} from My List`}
          >
            <BookmarkX className="h-3.5 w-3.5" /> Remove
          </Button>
        </div>
      ))}
    </div>
  );
}
