"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, Plus, Search, Trash2, Tv } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import type { AdminContentRow } from "@/types/admin";

export function ContentTable() {
  const router = useRouter();
  const [rows, setRows] = useState<AdminContentRow[] | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState<AdminContentRow | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (type !== "ALL") params.set("type", type);
    if (status !== "ALL") params.set("status", status);
    try {
      const res = await fetch(`/api/admin/content?${params.toString()}`);
      const json = await res.json();
      if (json.ok) setRows(json.data as AdminContentRow[]);
      else toast.error(json.error || "Could not load content.");
    } catch {
      toast.error("Network error.");
    }
  }, [q, type, status]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  const togglePublish = async (row: AdminContentRow) => {
    const next = row.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setRows((prev) => prev?.map((r) => (r.id === row.id ? { ...r, status: next } : r)) ?? null);
    try {
      const res = await fetch(`/api/admin/content/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success(next === "PUBLISHED" ? "Published — visible to members." : "Unpublished.");
    } catch (e) {
      setRows((prev) => prev?.map((r) => (r.id === row.id ? { ...r, status: row.status } : r)) ?? null);
      toast.error(e instanceof Error ? e.message : "Update failed.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      const res = await fetch(`/api/admin/content/${target.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success(`Deleted “${target.title}”.`);
      load();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search catalog…"
            aria-label="Search catalog"
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by type"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="ALL">All types</option>
            <option value="MOVIE">Movies</option>
            <option value="SERIES">Series</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="ALL">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Drafts</option>
          </select>
          <Link href="/admin/content/new">
            <Button className="gap-1.5 whitespace-nowrap">
              <Plus className="h-4 w-4" /> Add title
            </Button>
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/40">
              <TableHead>Title</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="hidden sm:table-cell">Assets</TableHead>
              <TableHead className="hidden lg:table-cell">Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows === null ? (
              [...Array(4)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                  No titles match. Use “Add title” to register your first Mux playback ID.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="max-w-[280px]">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-8 flex-none items-center justify-center overflow-hidden rounded-md bg-secondary">
                        {row.posterUrl ? (
                           
                          <img src={row.posterUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          row.type === "SERIES" ? <Tv className="h-4 w-4 text-muted-foreground" /> : <Film className="h-4 w-4 text-muted-foreground" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <Link href={`/admin/content/${row.id}`} className="block truncate text-sm font-semibold hover:text-primary">
                          {row.title}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {row.genres.map((g) => g.genre.name).join(", ") || "No genres"}
                          {row.releaseYear ? ` · ${row.releaseYear}` : ""}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="secondary">{row.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={row.status === "PUBLISHED"}
                        onCheckedChange={() => togglePublish(row)}
                        aria-label={`Toggle publish for ${row.title}`}
                      />
                      <span className="text-xs text-muted-foreground">
                        {row.status === "PUBLISHED" ? "Live" : "Draft"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="text-sm">
                      {row.videoAssets.length} asset{row.videoAssets.length === 1 ? "" : "s"}
                    </span>
                    {row.type === "SERIES" && (
                      <span className="block text-xs text-muted-foreground">
                        {row.seasons.reduce((acc, s) => acc + s._count.episodes, 0)} episodes
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                    {new Date(row.updatedAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/content/${row.id}`}>
                        <Button variant="ghost" size="sm">Edit</Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`Delete ${row.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteTarget?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the title{deleteTarget?.type === "SERIES" ? ", its seasons and episodes" : ""} with
              all registered video assets and watch progress. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDelete}>
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
