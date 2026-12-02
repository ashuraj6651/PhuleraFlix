"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const typeOptions = [
  { value: "ALL", label: "All" },
  { value: "MOVIE", label: "Movies" },
  { value: "SERIES", label: "Series" },
];

export function BrowseFilters({
  initialQuery,
  initialType,
  initialGenre,
  genres,
  autoFocus,
}: {
  initialQuery: string;
  initialType: "ALL" | "MOVIE" | "SERIES";
  initialGenre: string;
  genres: string[];
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState(initialType);
  const [genre, setGenre] = useState(initialGenre);

  const apply = (next: { q?: string; type?: string; genre?: string }) => {
    const params = new URLSearchParams(searchParams.toString());
    const q = next.q ?? query;
    const t = next.type ?? type;
    const g = next.genre ?? genre;
    if (q) params.set("q", q);
    else params.delete("q");
    if (t && t !== "ALL") params.set("type", t);
    else params.delete("type");
    if (g && g !== "ALL") params.set("genre", g);
    else params.delete("genre");
    params.delete("focus");
    router.replace(`/browse?${params.toString()}`, { scroll: false });
  };

  // Debounced search-as-you-type
  useEffect(() => {
    const t = setTimeout(() => {
      if (query !== initialQuery) apply({ q: query });
    }, 400);
    return () => clearTimeout(t);
     
  }, [query]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply({ q: query });
        }}
        className="relative flex-1"
        role="search"
      >
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles…"
          aria-label="Search titles"
          className="pl-9 pr-9"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              apply({ q: "" });
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      <div className="flex gap-1 rounded-full bg-secondary p-1" role="tablist" aria-label="Content type">
        {typeOptions.map((opt) => (
          <button
            key={opt.value}
            role="tab"
            aria-selected={type === opt.value}
            onClick={() => {
              setType(opt.value as typeof type);
              apply({ type: opt.value });
            }}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              type === opt.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <Select
        value={genre || "ALL"}
        onValueChange={(v) => {
          setGenre(v);
          apply({ genre: v });
        }}
      >
        <SelectTrigger className="w-full sm:w-44" aria-label="Filter by genre">
          <SelectValue placeholder="Genre" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All genres</SelectItem>
          {genres.map((g) => (
            <SelectItem key={g} value={g}>
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
