import { ContentTable } from "@/components/admin/content-table";

export const metadata = { title: "Content" };

export default function AdminContentPage() {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-tight">Content management</h2>
        <p className="text-sm text-muted-foreground">
          Add, edit, publish and delete titles. Register existing Mux assets by playback ID inside each
          title&apos;s editor.
        </p>
      </div>
      <ContentTable />
    </div>
  );
}
