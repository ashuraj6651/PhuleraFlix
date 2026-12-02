"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AssetManager } from "@/components/admin/asset-manager";
import type { AdminSeasonRow } from "@/types/admin";

export function SeasonsManager({
  contentId,
  seasons,
}: {
  contentId: string;
  seasons: AdminSeasonRow[];
}) {
  const router = useRouter();
  const [openSeasons, setOpenSeasons] = useState<Set<string>>(new Set(seasons.map((s) => s.id)));
  const [openAssets, setOpenAssets] = useState<Set<string>>(new Set());
  const [openEpisodeEdit, setOpenEpisodeEdit] = useState<Set<string>>(new Set());
  const [showAddSeason, setShowAddSeason] = useState(false);
  const [editSeason, setEditSeason] = useState<{ id: string; number: string; title: string } | null>(null);
  const [showAddEpisode, setShowAddEpisode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteSeason, setDeleteSeason] = useState<AdminSeasonRow | null>(null);
  const [deleteEpisode, setDeleteEpisode] = useState<{ id: string; title: string } | null>(null);

  // form state
  const [seasonNumber, setSeasonNumber] = useState(String(seasons.length + 1));
  const [seasonTitle, setSeasonTitle] = useState("");
  const [epNumber, setEpNumber] = useState("1");
  const [epTitle, setEpTitle] = useState("");
  const [epDuration, setEpDuration] = useState("");
  const [epDesc, setEpDesc] = useState("");
  const [epPoster, setEpPoster] = useState("");
  const [editEp, setEditEp] = useState({ id: "", number: "", title: "", duration: "", description: "", posterUrl: "" });

  const toggle = (set: Set<string>, id: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  };

  const addSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/content/${contentId}/seasons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonNumber: Number(seasonNumber), title: seasonTitle }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not add the season.");
        return;
      }
      toast.success(`Season ${json.data.seasonNumber} added.`);
      setShowAddSeason(false);
      setSeasonTitle("");
      setSeasonNumber(String(seasons.length + 2));
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const addEpisode = async (seasonId: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/seasons/${seasonId}/episodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episodeNumber: Number(epNumber),
          title: epTitle,
          description: epDesc,
          durationSec: epDuration === "" ? null : Number(epDuration) * 60,
          posterUrl: epPoster,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not add the episode.");
        return;
      }
      toast.success("Episode added — register its playback ID next.");
      setShowAddEpisode(null);
      setEpTitle("");
      setEpDesc("");
      setEpPoster("");
      setEpNumber(String(Number(epNumber) + 1));
      setOpenAssets((prev) => new Set(prev).add(json.data.id));
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const saveSeason = async () => {
    if (!editSeason) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/seasons/${editSeason.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonNumber: Number(editSeason.number), title: editSeason.title }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) { toast.error(json.error || "Could not update season."); return; }
      setEditSeason(null);
      toast.success("Season updated.");
      router.refresh();
    } catch { toast.error("Network error."); }
    finally { setBusy(false); }
  };

  const saveEpisode = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/episodes/${editEp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episodeNumber: Number(editEp.number),
          title: editEp.title,
          durationSec: editEp.duration === "" ? null : Number(editEp.duration) * 60,
          description: editEp.description,
          posterUrl: editEp.posterUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not save the episode.");
        return;
      }
      toast.success("Episode updated.");
      setOpenEpisodeEdit(new Set());
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (episodeId: string, published: boolean) => {
    const res = await fetch(`/api/admin/episodes/${episodeId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !published }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) { toast.error(json.error || "Could not change episode visibility."); return; }
    toast.success(!published ? "Episode published." : "Episode unpublished.");
    router.refresh();
  };

  const confirmDeleteSeason = async () => {
    if (!deleteSeason) return;
    const id = deleteSeason.id;
    setDeleteSeason(null);
    try {
      const res = await fetch(`/api/admin/seasons/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("Season and its episodes deleted.");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  const confirmDeleteEpisode = async () => {
    if (!deleteEpisode) return;
    const id = deleteEpisode.id;
    setDeleteEpisode(null);
    try {
      const res = await fetch(`/api/admin/episodes/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("Episode deleted.");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  const nextEpisodeNumber = (season: AdminSeasonRow) =>
    season.episodes.reduce((m, e) => Math.max(m, e.episodeNumber), 0) + 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Seasons & episodes
        </h3>
        {!showAddSeason && (
          <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => setShowAddSeason(true)}>
            <Plus className="h-3.5 w-3.5" /> Add season
          </Button>
        )}
      </div>

      {showAddSeason && (
        <form onSubmit={addSeason} className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="seasonNumber">Season #</Label>
              <Input id="seasonNumber" type="number" min={1} required value={seasonNumber} onChange={(e) => setSeasonNumber(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="seasonTitle">Season title (optional)</Label>
              <Input id="seasonTitle" value={seasonTitle} onChange={(e) => setSeasonTitle(e.target.value)} placeholder="e.g. The Final Chapter" />
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddSeason(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={busy} className="gap-1.5">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Add season
            </Button>
          </div>
        </form>
      )}

      {seasons.length === 0 && !showAddSeason && (
        <p className="rounded-lg border border-dashed border-border/70 px-3 py-6 text-center text-xs text-muted-foreground">
          No seasons yet. Add a season, then episodes — each episode gets its own Mux playback ID.
        </p>
      )}

      <div className="space-y-3">
        {seasons.map((season) => {
          const open = openSeasons.has(season.id);
          return (
            <div key={season.id} className="overflow-hidden rounded-xl border border-border/60">
              <div className="flex items-center gap-3 bg-secondary/40 px-3 py-2.5">
                <button
                  onClick={() => toggle(openSeasons, season.id, setOpenSeasons)}
                  className="flex flex-1 items-center gap-2 text-left"
                  aria-expanded={open}
                >
                  {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  <span className="text-sm font-bold">
                    Season {season.seasonNumber}
                    {season.title && <span className="ml-2 font-medium text-muted-foreground">{season.title}</span>}
                  </span>
                  <span className="text-xs text-muted-foreground">· {season.episodes.length} episodes</span>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditSeason({ id: season.id, number: String(season.seasonNumber), title: season.title ?? "" })}
                  aria-label={`Edit season ${season.seasonNumber}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteSeason(season)}
                  aria-label={`Delete season ${season.seasonNumber}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>

              {editSeason?.id === season.id && <div className="grid gap-2 border-b border-border/60 bg-card p-3 sm:grid-cols-[120px_1fr_auto]">
                <Input aria-label="Season number" type="number" min={1} value={editSeason.number} onChange={(e) => setEditSeason({ ...editSeason, number: e.target.value })} />
                <Input aria-label="Season title" value={editSeason.title} onChange={(e) => setEditSeason({ ...editSeason, title: e.target.value })} placeholder="Season title" />
                <div className="flex gap-2"><Button variant="ghost" size="sm" onClick={() => setEditSeason(null)}>Cancel</Button><Button size="sm" disabled={busy} onClick={saveSeason}>Save</Button></div>
              </div>}

              {open && (
                <div className="space-y-3 p-3">
                  {season.episodes.map((episode) => (
                    <div key={episode.id} className="rounded-lg border border-border/60 p-3">
                      {openEpisodeEdit.has(episode.id) && editEp.id === episode.id ? (
                        <div className="space-y-3">
                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                              <Label>Episode #</Label>
                              <Input type="number" min={1} value={editEp.number} onChange={(e) => setEditEp({ ...editEp, number: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                              <Label>Title</Label>
                              <Input value={editEp.title} onChange={(e) => setEditEp({ ...editEp, title: e.target.value })} />
                            </div>
                            <div className="space-y-1">
                              <Label>Duration (min)</Label>
                              <Input type="number" min={1} value={editEp.duration} onChange={(e) => setEditEp({ ...editEp, duration: e.target.value })} />
                            </div>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1"><Label>Description</Label><Textarea rows={2} value={editEp.description} onChange={(e) => setEditEp({ ...editEp, description: e.target.value })} /></div>
                            <div className="space-y-1"><Label>Thumbnail URL</Label><Input type="url" value={editEp.posterUrl} onChange={(e) => setEditEp({ ...editEp, posterUrl: e.target.value })} /></div>
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => toggle(openEpisodeEdit, episode.id, setOpenEpisodeEdit)} className="gap-1">
                              <X className="h-3.5 w-3.5" /> Cancel
                            </Button>
                            <Button size="sm" disabled={busy} onClick={saveEpisode}>Save</Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-primary/15 text-sm font-extrabold text-primary">
                              {episode.episodeNumber}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{episode.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {episode.durationSec ? `${Math.round(episode.durationSec / 60)} min · ` : ""}
                                {episode.videoAssets.length} asset{episode.videoAssets.length === 1 ? "" : "s"} · {episode.published ? "Published" : "Unpublished"}
                              </p>
                            </div>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" onClick={() => togglePublished(episode.id, episode.published)}>{episode.published ? "Unpublish" : "Publish"}</Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggle(openAssets, episode.id, setOpenAssets)}
                                aria-expanded={openAssets.has(episode.id)}
                              >
                                {openAssets.has(episode.id) ? "Hide assets" : "Playback ID"}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Edit episode ${episode.title}`}
                                onClick={() => {
                                  setEditEp({
                                    id: episode.id,
                                    number: String(episode.episodeNumber),
                                    title: episode.title,
                                    duration: episode.durationSec ? String(Math.round(episode.durationSec / 60)) : "",
                                    description: episode.description ?? "",
                                    posterUrl: episode.posterUrl ?? "",
                                  });
                                  setOpenEpisodeEdit(new Set([episode.id]));
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteEpisode({ id: episode.id, title: episode.title })}
                                aria-label={`Delete episode ${episode.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          {openAssets.has(episode.id) && (
                            <div className="mt-3 border-t border-border/60 pt-3">
                              <AssetManager
                                episodeId={episode.id}
                                assets={episode.videoAssets}
                                ownerLabel={`“${episode.title}”`}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}

                  {showAddEpisode === season.id ? (
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label>Episode #</Label>
                          <Input type="number" min={1} value={epNumber} onChange={(e) => setEpNumber(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Title *</Label>
                          <Input value={epTitle} onChange={(e) => setEpTitle(e.target.value)} placeholder="Episode title" />
                        </div>
                        <div className="space-y-1">
                          <Label>Duration (min)</Label>
                          <Input type="number" min={1} value={epDuration} onChange={(e) => setEpDuration(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Description</Label>
                          <Textarea rows={2} value={epDesc} onChange={(e) => setEpDesc(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label>Thumbnail URL</Label>
                          <Input type="url" value={epPoster} onChange={(e) => setEpPoster(e.target.value)} />
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setShowAddEpisode(null)}>Cancel</Button>
                        <Button size="sm" disabled={busy || !epTitle.trim()} onClick={() => addEpisode(season.id)} className="gap-1.5">
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add episode
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full gap-1.5"
                      onClick={() => {
                        setEpNumber(String(nextEpisodeNumber(season)));
                        setShowAddEpisode(season.id);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add episode to season {season.seasonNumber}
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <AlertDialog open={deleteSeason !== null} onOpenChange={(o) => !o && setDeleteSeason(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete season {deleteSeason?.seasonNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              All {deleteSeason?.episodes.length ?? 0} episodes and their registered video assets will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDeleteSeason}>
              Delete season
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteEpisode !== null} onOpenChange={(o) => !o && setDeleteEpisode(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteEpisode?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The episode and its registered playback ID will be removed permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDeleteEpisode}>
              Delete episode
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
