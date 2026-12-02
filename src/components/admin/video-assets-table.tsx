"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Search, Tv } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { assetStatusBadgeClass, type AdminVideoAssetRow } from "@/types/admin";

export function VideoAssetsTable() {
  const [rows, setRows] = useState<AdminVideoAssetRow[] | null>(null);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/video-assets");
      const json = await res.json();
      if (json.ok) setRows(json.data as AdminVideoAssetRow[]);
      else toast.error(json.error || "Could not load assets.");
    } catch {
      toast.error("Network error.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async (row: AdminVideoAssetRow) => {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/video-assets/${row.id}/verify`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Verification failed.");
        return;
      }
      toast.info(`Mux says: ${json.data.statusMessage || json.data.status}`);
      load();
    } catch {
      toast.error("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered: AdminVideoAssetRow[] = (rows ?? []).filter((r) => {
    if (!q.trim()) return true;
    const needle = q.trim().toLowerCase();
    return (
      r.muxPlaybackId.toLowerCase().includes(needle) ||
      (r.label ?? "").toLowerCase().includes(needle) ||
      (r.content?.title ?? r.episode?.season.content.title ?? "").toLowerCase().includes(needle)
    );
  });

  const ownerOf = (row: AdminVideoAssetRow) => {
    if (row.content) return { label: `${row.content.title}`, href: `/admin/content/${row.content.id}` };
    if (row.episode)
      return {
        label: `${row.episode.season.content.title} · S${String(row.episode.season.seasonNumber).padStart(2, "0")}E${String(row.episode.episodeNumber).padStart(2, "0")} “${row.episode.title}”`,
        href: `/admin/content/${row.episode.season.contentId}`,
      };
    return { label: "Unattached", href: null };
  };

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by playback ID or title…"
          aria-label="Filter assets"
          className="pl-9"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/40">
              <TableHead>Playback ID</TableHead>
              <TableHead>Attached to</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered === null ? (
              [...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  No video assets registered yet. Add playback IDs from a title&apos;s editor.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => {
                const owner = ownerOf(row);
                return (
                  <TableRow key={row.id}>
                    <TableCell className="max-w-[240px]">
                      <p className="truncate font-mono text-sm">{row.muxPlaybackId}</p>
                      {row.label && <p className="truncate text-xs text-muted-foreground">{row.label}</p>}
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      {owner.href ? (
                        <Link href={owner.href} className="flex items-center gap-1.5 truncate text-sm hover:text-primary">
                          {row.content ? null : <Tv className="h-3.5 w-3.5 flex-none text-muted-foreground" />}
                          <span className="truncate">{owner.label}</span>
                        </Link>
                      ) : (
                        <span className="text-sm text-muted-foreground">Unattached</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={assetStatusBadgeClass(row.status)}>
                        {row.status}
                      </Badge>
                      {row.statusMessage && (
                        <p className="mt-1 max-w-[220px] truncate text-xs text-muted-foreground" title={row.statusMessage}>
                          {row.statusMessage}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                      {new Date(row.updatedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => verify(row)}
                        disabled={busyId === row.id}
                        className="gap-1.5"
                      >
                        {busyId === row.id ? (
                          <BadgeCheck className="h-3.5 w-3.5 animate-pulse" />
                        ) : (
                          <BadgeCheck className="h-3.5 w-3.5" />
                        )}
                        Verify
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
