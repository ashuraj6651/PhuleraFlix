import { ContentForm } from "@/components/admin/content-form";

export const metadata = { title: "New title" };

export default function NewContentPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-tight">Add a title</h2>
        <p className="text-sm text-muted-foreground">
          After creating the title you&apos;ll register its Mux playback ID — no re-upload needed.
        </p>
      </div>
      <ContentForm mode="create" />
    </div>
  );
}
