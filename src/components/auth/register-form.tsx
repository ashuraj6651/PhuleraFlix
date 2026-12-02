"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2, MailCheck, ShieldAlert, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type InviteState =
  | { checking: true }
  | { checking: false; valid: true; lockedEmail: string | null }
  | { checking: false; valid: false };

export function RegisterForm({ token }: { token: string }) {
  const router = useRouter();
  const [invite, setInvite] = useState<InviteState>(
    token ? { checking: true } : { checking: false, valid: false }
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setInvite({ checking: false, valid: false });
      return;
    }
    fetch(`/api/auth/register?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && json.data.valid) {
          setInvite({ checking: false, valid: true, lockedEmail: json.data.email });
          if (json.data.email) setEmail(json.data.email);
        } else {
          setInvite({ checking: false, valid: false });
        }
      })
      .catch(() => setInvite({ checking: false, valid: false }));
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error || "Registration failed.");
        return;
      }
      toast.success("Account created — signing you in…");
      const login = await signIn("credentials", { email, password, redirect: false });
      if (login && !login.error) {
        router.push("/");
        router.refresh();
      } else {
        router.push("/login");
      }
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (invite.checking) {
    return (
      <Card className="flex items-center justify-center gap-3 border-border/70 bg-card/80 p-10 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Checking your invitation…
      </Card>
    );
  }

  if (!invite.valid) {
    return (
      <Card className="border-border/70 bg-card/80 shadow-2xl backdrop-blur">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-extrabold">
            <ShieldAlert className="h-5 w-5 text-destructive" /> Invitation invalid
          </CardTitle>
          <CardDescription>
            This invitation link is missing, has already been used, or has expired. Ask the owner of
            PhuleraFlix for a fresh invite from the admin dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center rounded-md bg-secondary text-sm font-medium transition-colors hover:bg-secondary/80"
          >
            Go to sign in
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 bg-card/80 shadow-2xl backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-extrabold">
          <MailCheck className="h-5 w-5 text-primary" /> You&apos;re invited
        </CardTitle>
        <CardDescription>
          Finish creating your account. Your invite grants a standard member account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={80}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              readOnly={Boolean(invite.lockedEmail)}
              className={invite.lockedEmail ? "opacity-80" : ""}
            />
            {invite.lockedEmail && (
              <p className="text-xs text-muted-foreground">This invite is locked to this address.</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters, letters + numbers"
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">
              Minimum 8 characters with at least one letter and one number.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full gap-2" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Create account
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
