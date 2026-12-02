"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminContentDetail } from "@/types/admin";
import { cn } from "@/lib/utils";

type Props = {
  mode: "create" | "edit";
  contentId?: string;
  initial?: AdminContentDetail;
};

export function ContentForm({ mode, contentId, initial }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [type, setType] = useState(initial?.type ?? "MOVIE");
  const [posterUrl, setPosterUrl] = useState(initial?.posterUrl ?? "");
  const [backdropUrl, setBackdropUrl] = useState(initial?.backdropUrl ?? "");
  const [releaseYear, setReleaseYear] = useState(initial?.releaseYear?.toString() ?? "");
  const [language, setLanguage] = useState(initial?.language ?? "");
  const [durationMin, setDurationMin] = useState(
    initial?.durationSec ? Math.round(initial.durationSec / 60).toString() : ""
  );
  const [status, setStatus] = useState(initial?.status ?? "DRAFT");
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [genres, setGenres] = useState<string[]>(initial?.genres.map((g) => g.genre.name) ?? []);
  const [genreInput, setGenreInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/genres")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          const all = (json.data as { id: string; name: string }[]).map((g) => g.name);
          setSuggestions(all.filter((n) => !genres.includes(n)));
        }
      })
      .catch(() => {});
     
  }, []);

  const addGenre = (name: string) => {
    const clean = name.trim();
    if (!clean || genres.includes(clean)) return;
    setGenres((prev) => [...prev, clean].slice(0, 12));
    setGenreInput("");
    setSuggestions((prev) => prev.filter((s) => s !== clean));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title,
        description,
        type,
        posterUrl,
        backdropUrl,
        releaseYear: releaseYear === "" ? null : Number(releaseYear),
        language,
        durationSec: durationMin === "" ? null : Number(durationMin) * 60,
        status,
        featured,
        genres,
      };
      const res = await fetch(
        mode === "create" ? "/api/admin/content" : `/api/admin/content/${contentId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Save failed.");
        return;
      }
      if (mode === "create") {
        toast.success("Title created — now register its Mux playback ID.");
        router.push(`/admin/content/${json.data.id}`);
      } else {
        toast.success("Saved.");
        router.refresh();
      }
    } catch {
      toast.error("Network error — try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card className="bg-card/70">
        <CardHeader>
          <CardTitle className="text-base">{mode === "create" ? "New title" : "Title details"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={5000}
              placeholder="What is this title about?"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Content type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MOVIE">Movie</SelectItem>
                <SelectItem value="SERIES">Series (seasons & episodes)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Publication status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">Draft — admins only</SelectItem>
                <SelectItem value="PUBLISHED">Published — members can watch</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="posterUrl">Poster URL</Label>
            <Input
              id="posterUrl"
              type="url"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://…/poster.jpg (2:3 works best)"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="backdropUrl">Backdrop URL</Label>
            <Input
              id="backdropUrl"
              type="url"
              value={backdropUrl}
              onChange={(e) => setBackdropUrl(e.target.value)}
              placeholder="https://…/backdrop.jpg (16:9)"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="releaseYear">Release year</Label>
            <Input
              id="releaseYear"
              type="number"
              min={1880}
              max={2100}
              value={releaseYear}
              onChange={(e) => setReleaseYear(e.target.value)}
              placeholder="2024"
            />
          </div>
          {type === "SERIES" && <div className="space-y-1.5">
            <Label htmlFor="language">Language</Label>
            <Input id="language" value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Hindi" maxLength={80} />
          </div>}
          <div className="space-y-1.5">
            <Label htmlFor="durationMin">Duration (minutes)</Label>
            <Input
              id="durationMin"
              type="number"
              min={1}
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              placeholder={type === "SERIES" ? "Optional for series" : "96"}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 px-4 py-3 sm:col-span-2">
            <div>
              <Label htmlFor="featured" className="cursor-pointer">Featured on hero</Label>
              <p className="text-xs text-muted-foreground">
                Featured titles appear first in the cinematic hero (needs a backdrop URL).
              </p>
            </div>
            <Switch id="featured" checked={featured} onCheckedChange={setFeatured} />
          </div>

          {/* Genres */}
          <div className="space-y-2 sm:col-span-2">
            <Label>Genres</Label>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <span
                  key={g}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary"
                >
                  {g}
                  <button
                    type="button"
                    aria-label={`Remove genre ${g}`}
                    onClick={() => setGenres((prev) => prev.filter((x) => x !== g))}
                    className="rounded-full hover:text-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {genres.length === 0 && <span className="text-xs text-muted-foreground">No genres selected.</span>}
            </div>
            <div className="flex gap-2">
              <Input
                value={genreInput}
                onChange={(e) => setGenreInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addGenre(genreInput);
                  }
                }}
                placeholder="Add a genre and press Enter"
                maxLength={60}
                className="max-w-xs"
              />
              <Button type="button" variant="secondary" size="icon" onClick={() => addGenre(genreInput)} aria-label="Add genre">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {suggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {suggestions.slice(0, 12).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addGenre(s)}
                    className={cn(
                      "rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    )}
                  >
                    + {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={() => router.push("/admin/content")}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy} className="gap-2">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {mode === "create" ? "Create title" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
