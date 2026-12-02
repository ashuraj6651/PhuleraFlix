import { requirePageAdmin } from "@/lib/permissions";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePageAdmin();
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the catalog, Mux playback IDs, invitations and members.
        </p>
      </div>
      <AdminNav />
      {children}
    </div>
  );
}
