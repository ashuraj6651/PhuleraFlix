import Link from "next/link";
import { Clapperboard, Film, KeyRound, TrendingUp, Tv, Users } from "lucide-react";
import { getAdminStats } from "@/services/user.service";
import { MuxReportCard } from "@/components/admin/mux-report-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const stats = await getAdminStats();

  const cards = [
    { label: "Total users", value: stats.totalUsers, hint: `${stats.activeUsers} active`, icon: Users },
    { label: "Movies", value: stats.totalMovies, icon: Film },
    { label: "Series", value: stats.totalSeries, icon: Tv },
    { label: "Published", value: stats.published, hint: `${stats.drafts} drafts`, icon: TrendingUp },
    { label: "Video assets", value: stats.assets, hint: `${stats.readyAssets} verified ready`, icon: KeyRound },
    { label: "Pending invites", value: stats.pendingInvites, icon: Clapperboard },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label} className="bg-card/70">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <c.icon className="h-3.5 w-3.5 text-primary" /> {c.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold">{c.value}</p>
              {c.hint && <p className="mt-0.5 text-xs text-muted-foreground">{c.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <MuxReportCard />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card/70">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Recently added content</CardTitle>
            <Link href="/admin/content">
              <Button variant="ghost" size="sm">Manage →</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.recentContent.length === 0 && (
              <p className="text-sm text-muted-foreground">No content yet — add your first title.</p>
            )}
            {stats.recentContent.map((c) => (
              <Link
                key={c.id}
                href={`/admin/content/${c.id}`}
                className="flex items-center gap-3 rounded-lg border border-border/50 p-2.5 transition-colors hover:border-primary/40"
              >
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md bg-secondary text-xs font-bold text-primary">
                  {c.type === "SERIES" ? <Tv className="h-4 w-4" /> : <Film className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(c.createdAt).toLocaleDateString()} · {c._count.videoAssets} asset
                    {c._count.videoAssets === 1 ? "" : "s"}
                  </p>
                </div>
                <Badge variant={c.status === "PUBLISHED" ? "default" : "secondary"} className="flex-none">
                  {c.status}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card/70">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Newest members</CardTitle>
            <Link href="/admin/users">
              <Button variant="ghost" size="sm">Manage →</Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.recentUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-3 rounded-lg border border-border/50 p-2.5">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                  {(u.name ?? u.email).slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{u.name || "—"}</p>
                  <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex flex-none items-center gap-1.5">
                  <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>{u.role}</Badge>
                  <Badge variant={u.status === "ACTIVE" ? "default" : "destructive"}>{u.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
