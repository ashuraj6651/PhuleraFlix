import { MuxReportCard } from "@/components/admin/mux-report-card";
import { VideoAssetsTable } from "@/components/admin/video-assets-table";

export const metadata = { title: "Videos" };

export default function AdminVideosPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-tight">Video / Mux management</h2>
        <p className="text-sm text-muted-foreground">
          Every registered playback ID with its verification status. Assets already processed on Mux are
          registered here by playback ID — never re-uploaded.
        </p>
      </div>
      <MuxReportCard />
      <VideoAssetsTable />
    </div>
  );
}
