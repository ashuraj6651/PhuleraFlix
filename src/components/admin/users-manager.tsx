"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Ban,
  Copy,
  Loader2,
  MailPlus,
  ShieldOff,
  Trash2,
  UserCog,
  XOctagon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminInviteRow, AdminUserRow } from "@/types/admin";

type Props = { currentUserEmail?: string };

export function UsersManager({ currentUserEmail }: Props) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [invites, setInvites] = useState<AdminInviteRow[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteUser, setDeleteUser] = useState<AdminUserRow | null>(null);
  const [deleteInvite, setDeleteInvite] = useState<AdminInviteRow | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteDays, setInviteDays] = useState("7");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [lastInviteToken, setLastInviteToken] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [uRes, iRes] = await Promise.all([
        fetch("/api/admin/users").then((r) => r.json()),
        fetch("/api/admin/invites").then((r) => r.json()),
      ]);
      if (uRes.ok) setUsers(uRes.data as AdminUserRow[]);
      else toast.error(uRes.error || "Could not load users.");
      if (iRes.ok) setInvites(iRes.data as AdminInviteRow[]);
    } catch {
      toast.error("Network error.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const patchUser = async (user: AdminUserRow, body: Record<string, string>) => {
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("User updated.");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteUser) return;
    const id = deleteUser.id;
    setDeleteUser(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("User deleted with all their data.");
      load();
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const createInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteBusy(true);
    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail || undefined, expiresInDays: Number(inviteDays) }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not create the invite.");
        return;
      }
      setLastInviteToken(json.data.token);
      toast.success("Invitation link generated.");
      load();
    } catch {
      toast.error("Network error.");
    } finally {
      setInviteBusy(false);
    }
  };

  const revokeInvite = async () => {
    if (!deleteInvite) return;
    const id = deleteInvite.id;
    setDeleteInvite(null);
    try {
      const res = await fetch(`/api/admin/invites/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error);
      toast.success("Invitation revoked.");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  const inviteLink = (token: string) =>
    `${typeof window !== "undefined" ? window.location.origin : ""}/register?token=${token}`;

  const inviteState = (invite: AdminInviteRow) => {
    if (invite.usedAt) return <Badge variant="secondary">Used</Badge>;
    if (new Date(invite.expiresAt) < new Date()) return <Badge variant="destructive">Expired</Badge>;
    return <Badge variant="outline" className="border-green-600/40 bg-green-600/15 text-green-400">Pending</Badge>;
  };

  return (
    <div className="space-y-8">
      {/* Invitations */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Invitations
          </h3>
          <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button className="gap-1.5">
                <MailPlus className="h-4 w-4" /> Invite a friend
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Generate an invitation link</DialogTitle>
                <DialogDescription>
                  Anyone with the link can register a standard member account. The link is single-use and
                  expires automatically. Invites can never create admin accounts.
                </DialogDescription>
              </DialogHeader>
              {lastInviteToken ? (
                <div className="space-y-3">
                  <Label>Share this link</Label>
                  <div className="flex gap-2">
                    <Input readOnly value={inviteLink(lastInviteToken)} className="font-mono text-xs" />
                    <Button
                      variant="secondary"
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(inviteLink(lastInviteToken));
                        toast.success("Link copied to clipboard.");
                      }}
                      aria-label="Copy invite link"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <DialogFooter>
                    <Button
                      onClick={() => {
                        setLastInviteToken(null);
                        setInviteEmail("");
                        setInviteOpen(false);
                      }}
                    >
                      Done
                    </Button>
                  </DialogFooter>
                </div>
              ) : (
                <form onSubmit={createInvite} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="inviteEmail">Email (optional)</Label>
                    <Input
                      id="inviteEmail"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="Lock the invite to one address"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Expires after</Label>
                    <Select value={inviteDays} onValueChange={setInviteDays}>
                      <SelectTrigger aria-label="Invite expiry">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 day</SelectItem>
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="14">14 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={inviteBusy} className="gap-2">
                      {inviteBusy && <Loader2 className="h-4 w-4 animate-spin" />} Generate link
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </div>

        <div className="overflow-hidden rounded-xl border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/40">
                <TableHead>Token</TableHead>
                <TableHead className="hidden sm:table-cell">Email lock</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Expires</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invites === null ? (
                [...Array(2)].map((_, i) => (
                  <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-7 w-full" /></TableCell></TableRow>
                ))
              ) : invites.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No invitations yet — generate the first one for a friend.
                  </TableCell>
                </TableRow>
              ) : (
                invites.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell className="max-w-[180px]">
                      <button
                        className="truncate font-mono text-xs text-primary hover:underline"
                        title="Copy invite link"
                        onClick={() => {
                          navigator.clipboard.writeText(inviteLink(invite.token));
                          toast.success("Link copied.");
                        }}
                      >
                        …{invite.token.slice(-10)}
                      </button>
                    </TableCell>
                    <TableCell className="hidden max-w-[180px] truncate text-xs text-muted-foreground sm:table-cell">
                      {invite.email ?? "Anyone with the link"}
                    </TableCell>
                    <TableCell>{inviteState(invite)}</TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                      {new Date(invite.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {!invite.usedAt && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteInvite(invite)}
                          aria-label="Revoke invitation"
                        >
                          <XOctagon className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Users */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Members</h3>
        <div className="overflow-hidden rounded-xl border border-border/60">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/40">
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Activity</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users === null ? (
                [...Array(3)].map((_, i) => (
                  <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-7 w-full" /></TableCell></TableRow>
                ))
              ) : (
                users.map((user) => {
                  const isSelf = user.email === currentUserEmail;
                  return (
                    <TableRow key={user.id}>
                      <TableCell className="max-w-[220px]">
                        <p className="truncate text-sm font-semibold">{user.name || "—"}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>{user.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.status === "ACTIVE" ? "outline" : "destructive"} className={user.status === "ACTIVE" ? "border-green-600/40 bg-green-600/15 text-green-400" : ""}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                        {user._count.favorites} favorites · {user._count.watchProgress} progress
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === user.id || isSelf}
                            onClick={() => patchUser(user, { status: user.status === "ACTIVE" ? "DISABLED" : "ACTIVE" })}
                            className={user.status === "ACTIVE" ? "text-amber-500 hover:text-amber-400" : "text-green-500 hover:text-green-400"}
                            title={user.status === "ACTIVE" ? "Disable — blocks access immediately" : "Reactivate"}
                          >
                            {user.status === "ACTIVE" ? <Ban className="h-4 w-4" /> : <BadgeCheck className="h-4 w-4" />}
                            {user.status === "ACTIVE" ? "Disable" : "Enable"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === user.id || isSelf}
                            onClick={() => patchUser(user, { role: user.role === "ADMIN" ? "USER" : "ADMIN" })}
                            title={user.role === "ADMIN" ? "Demote to USER" : "Promote to ADMIN"}
                          >
                            {user.role === "ADMIN" ? <ShieldOff className="h-4 w-4" /> : <UserCog className="h-4 w-4" />}
                            {user.role === "ADMIN" ? "Demote" : "Make admin"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === user.id || isSelf}
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteUser(user)}
                            aria-label={`Delete ${user.email}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground">
          Your own account cannot be disabled, demoted or deleted from here — that protects you from
          locking yourself out.
        </p>
      </section>

      <AlertDialog open={deleteUser !== null} onOpenChange={(o) => !o && setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteUser?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their favorites and watch history are removed too. If they should just lose access for a
              while, prefer “Disable” instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDeleteUser}>
              Delete user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteInvite !== null} onOpenChange={(o) => !o && setDeleteInvite(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this invitation?</AlertDialogTitle>
            <AlertDialogDescription>
              The link stops working immediately. This cannot be undone — generate a new invite if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={revokeInvite}>
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
