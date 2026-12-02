"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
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
import { assetStatusBadgeClass, type AdminAssetRow } from "@/types/admin";

type Props = {
  contentId?: string;
  episodeId?: string;
  assets: AdminAssetRow[];
  /** Human context shown in the add-form hint */
  ownerLabel: string;
};

/**
 * Video-asset manager for one movie or one episode. Registers EXISTING Mux
 * assets by playback ID (no upload), and supports replacing the playback ID —
 * the player picks up the change immediately, no redeploy.
 */
export function AssetManager({ contentId, episodeId, assets, ownerLabel }: Props) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminAssetRow | null>(null);

  // add-form state
  const [label, setLabel] = useState("");
  const [playbackId, setPlaybackId] = useState("");
  const [muxAssetId, setMuxAssetId] = useState("");
  const [status, setStatus] = useState("UNVERIFIED");
  const [playbackPolicy, setPlaybackPolicy] = useState("SIGNED");
  const [isPrimary, setIsPrimary] = useState(false);

  // edit-form state
  const [editLabel, setEditLabel] = useState("");
  const [editPlaybackId, setEditPlaybackId] = useState("");
  const [editMuxAssetId, setEditMuxAssetId] = useState("");
  const [editPlaybackPolicy, setEditPlaybackPolicy] = useState("SIGNED");

  const ownerPayload = contentId ? { contentId } : { episodeId: episodeId! };

  const resetAdd = () => {
    setAdding(false);
    setLabel("");
    setPlaybackId("");
    setMuxAssetId("");
    setStatus("UNVERIFIED");
    setIsPrimary(false);
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/admin/video-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...ownerPayload, label, muxPlaybackId: playbackId.trim(), muxAssetId, status, isPrimary, playbackPolicy }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not add the asset.");
        return;
      }
      toast.success("Playback ID registered.");
      resetAdd();
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (asset: AdminAssetRow) => {
    setEditingId(asset.id);
    setEditLabel(asset.label ?? "");
    setEditPlaybackId(asset.muxPlaybackId);
    setEditMuxAssetId(asset.muxAssetId ?? "");
    setEditPlaybackPolicy(asset.playbackPolicy ?? "SIGNED");
  };

  const saveEdit = async (asset: AdminAssetRow) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/video-assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: editLabel, muxPlaybackId: editPlaybackId.trim(), muxAssetId: editMuxAssetId, playbackPolicy: editPlaybackPolicy }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not save the asset.");
        return;
      }
      toast.success("Asset updated — the player uses the new ID immediately.");
      setEditingId(null);
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (asset: AdminAssetRow) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/video-assets/${asset.id}/verify`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Verification failed.");
        return;
      }
      toast.info(`Mux says: ${json.data.statusMessage || json.data.status}`);
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const togglePrimary = async (asset: AdminAssetRow) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/video-assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrimary: !asset.isPrimary }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not update.");
        return;
      }
      router.refresh();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await fetch(`/api/admin/video-assets/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("Asset removed.");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Video assets ({assets.length})
        </h4>
        {!adding && (
          <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add playback ID
          </Button>
        )}
      </div>

      {assets.length === 0 && !adding && (
        <p className="rounded-lg border border-dashed border-border/70 px-3 py-4 text-center text-xs text-muted-foreground">
          No video registered for {ownerLabel} yet. Add the Mux playback ID of an asset that is already
          processed on your Mux account — no re-upload needed.
        </p>
      )}

      {adding && (
        <form onSubmit={add} className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor={`pbid-${contentId ?? episodeId}`}>Mux Playback ID *</Label>
              <Input
                id={`pbid-${contentId ?? episodeId}`}
                required
                value={playbackId}
                onChange={(e) => setPlaybackId(e.target.value)}
                placeholder="Paste a playback ID from your Mux dashboard"
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`assetid-${contentId ?? episodeId}`}>Mux Asset ID (optional)</Label>
              <Input
                id={`assetid-${contentId ?? episodeId}`}
                value={muxAssetId}
                onChange={(e) => setMuxAssetId(e.target.value)}
                placeholder="enables status verification"
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`lbl-${contentId ?? episodeId}`}>Label</Label>
              <Input
                id={`lbl-${contentId ?? episodeId}`}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. 1080p main"
              />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                aria-label="Asset status"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="UNVERIFIED">Unverified</option>
                <option value="READY">Ready</option>
                <option value="ERRORED">Errored</option>
              </select>
            </div>
            <div className="space-y-1"><Label>Playback policy</Label><select value={playbackPolicy} onChange={(e) => setPlaybackPolicy(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="SIGNED">Signed (private)</option><option value="PUBLIC">Public</option></select></div>
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={isPrimary} onCheckedChange={(v) => setIsPrimary(v === true)} />
              Primary asset (used by the Watch button)
            </label>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={resetAdd}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={busy} className="gap-1.5">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
                Register
              </Button>
            </div>
          </div>
        </form>
      )}

      <ul className="space-y-2">
        {assets.map((asset) => (
          <li key={asset.id} className="rounded-lg border border-border/60 bg-secondary/30 p-3">
            {editingId === asset.id ? (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label>Playback ID</Label>
                    <Input value={editPlaybackId} onChange={(e) => setEditPlaybackId(e.target.value)} className="font-mono text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label>Asset ID</Label>
                    <Input value={editMuxAssetId} onChange={(e) => setEditMuxAssetId(e.target.value)} className="font-mono text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label>Label</Label>
                    <Input value={editLabel} onChange={(e) => setEditLabel(e.target.value)} />
                  </div>
                  <div className="space-y-1"><Label>Playback policy</Label><select value={editPlaybackPolicy} onChange={(e) => setEditPlaybackPolicy(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="SIGNED">Signed (private)</option><option value="PUBLIC">Public</option></select></div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(null)} className="gap-1">
                    <X className="h-3.5 w-3.5" /> Cancel
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => saveEdit(asset)} className="gap-1.5">
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Save
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => togglePrimary(asset)}
                  disabled={busy}
                  aria-label={asset.isPrimary ? "Unset primary" : "Set as primary"}
                  title={asset.isPrimary ? "Primary asset — click to unset" : "Set as primary"}
                  className="rounded-md p-1 text-amber-400 transition-transform hover:scale-110 disabled:opacity-50"
                >
                  <Star className={asset.isPrimary ? "h-4 w-4 fill-current" : "h-4 w-4 opacity-40"} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-sm">{asset.muxPlaybackId}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {asset.label ?? "Unlabeled"} · {asset.playbackPolicy === "PUBLIC" ? "Public playback" : "Signed playback"}
                    {asset.statusMessage ? ` · ${asset.statusMessage}` : ""}
                  </p>
                </div>
                <Badge variant="outline" className={assetStatusBadgeClass(asset.status)}>
                  {asset.status}
                </Badge>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => verify(asset)} disabled={busy} title="Verify against Mux API">
                    Verify
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => startEdit(asset)} aria-label="Edit asset">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteTarget(asset)}
                    aria-label="Delete asset"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this video asset?</AlertDialogTitle>
            <AlertDialogDescription>
              The playback ID will be unlinked from {ownerLabel}. Watch progress entries for it are also removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDelete}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
