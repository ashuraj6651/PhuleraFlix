import { requirePageAdmin } from "@/lib/permissions";
import { UsersManager } from "@/components/admin/users-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const admin = await requirePageAdmin();
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-bold tracking-tight">Users & invitations</h2>
        <p className="text-sm text-muted-foreground">
          There is no public signup — new members join with invitation links you generate here. Disabled
          users lose access immediately.
        </p>
      </div>
      <UsersManager currentUserEmail={admin.email} />
    </div>
  );
}
