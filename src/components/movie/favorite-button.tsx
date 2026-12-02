"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  contentId,
  initial,
  variant = "button",
  className,
}: {
  contentId: string;
  initial: boolean;
  variant?: "button" | "icon";
  className?: string;
}) {
  const [inList, setInList] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/my-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not update My List.");
        return;
      }
      setInList(json.data.inList);
      toast.success(json.data.inList ? "Added to My List" : "Removed from My List");
      if (window.location.pathname === "/my-list") {
        startTransition(() => router.refresh());
      }
    } catch {
      toast.error("Network error — try again.");
    } finally {
      setBusy(false);
    }
  };

  if (variant === "icon") {
    return (
      <Button
        variant="secondary"
        size="icon"
        onClick={toggle}
        disabled={busy}
        aria-label={inList ? "Remove from My List" : "Add to My List"}
        aria-pressed={inList}
        className={cn("h-11 w-11 rounded-full bg-white/15 backdrop-blur hover:bg-white/25", className)}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : inList ? (
          <BookmarkCheck className="h-5 w-5 text-primary" />
        ) : (
          <Bookmark className="h-5 w-5" />
        )}
      </Button>
    );
  }

  return (
    <Button onClick={toggle} disabled={busy} variant="secondary" className={cn("gap-2", className)}>
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : inList ? (
        <BookmarkCheck className="h-4 w-4 text-primary" />
      ) : (
        <Bookmark className="h-4 w-4" />
      )}
      {inList ? "In My List" : "Add to My List"}
    </Button>
  );
}
