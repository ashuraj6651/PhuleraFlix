import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requirePageAdmin } from "@/lib/permissions";
import { adminGetContent, NotFoundError } from "@/services/movie.service";
import { ContentForm } from "@/components/admin/content-form";
import { AssetManager } from "@/components/admin/asset-manager";
import { SeasonsManager } from "@/components/admin/seasons-manager";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit title" };

type Params = Promise<{ id: string }>;

export default async function EditContentPage({ params }: { params: Params }) {
  await requirePageAdmin();
  const { id } = await params;

  let content;
  try {
    content = await adminGetContent(id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  // Serialize for the client components.
  const initial = {
    ...content,
    createdAt: content.createdAt.toISOString(),
    updatedAt: content.updatedAt.toISOString(),
    videoAssets: content.videoAssets.map((a) => ({ ...a, updatedAt: a.updatedAt.toISOString() })),
    seasons: content.seasons.map((s) => ({
      ...s,
      episodes: s.episodes.map((e) => ({
        ...e,
        updatedAt: e.updatedAt.toISOString(),
        videoAssets: e.videoAssets.map((a) => ({ ...a, updatedAt: a.updatedAt.toISOString() })),
      })),
    })),
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-bold tracking-tight">Edit “{content.title}”</h2>
          <p className="text-sm text-muted-foreground">
            Swap playback IDs anytime — the player reads them from the database at request time.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Badge variant={content.status === "PUBLISHED" ? "default" : "secondary"}>{content.status}</Badge>
          <Link
            href={`/title/${content.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View public page
          </Link>
        </div>
      </div>

      <ContentForm mode="edit" contentId={content.id} initial={initial} />

      {content.type === "MOVIE" ? (
        <Card className="bg-card/70">
          <CardHeader>
            <CardTitle className="text-base">Video assets — Mux playback IDs</CardTitle>
          </CardHeader>
          <CardContent>
            <AssetManager contentId={content.id} assets={initial.videoAssets} ownerLabel={`“${content.title}”`} />
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card/70">
          <CardHeader>
            <CardTitle className="text-base">Seasons & episodes</CardTitle>
          </CardHeader>
          <CardContent>
            <SeasonsManager contentId={content.id} seasons={initial.seasons} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
