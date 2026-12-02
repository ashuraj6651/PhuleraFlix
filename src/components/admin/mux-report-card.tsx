"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { MuxConfigReportView } from "@/types";
import { cn } from "@/lib/utils";

export function MuxReportCard({ className }: { className?: string }) {
  const [report, setReport] = useState<MuxConfigReportView | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/mux");
      const json = await res.json();
      if (json.ok) setReport(json.data as MuxConfigReportView);
      else toast.error(json.error || "Could not read Mux configuration.");
    } catch {
      toast.error("Network error.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const items = [
    {
      label: "MUX_TOKEN_ID + MUX_TOKEN_SECRET (asset verification)",
      ok: Boolean(report?.apiConfigured),
    },
    {
      label: "MUX_SIGNING_KEY_ID (signed playback)",
      ok: Boolean(report?.signingConfigured),
    },
    {
      label: "MUX_SIGNING_PRIVATE_KEY_BASE64 (Base64 RSA key)",
      ok: Boolean(report?.signingConfigured),
    },
  ];

  return (
    <Card className={cn("bg-card/70", className)}>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-base">Mux playback configuration</CardTitle>
          <CardDescription>
            Secrets live only in server environment variables — they are never exposed to the browser.
          </CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={load} disabled={busy} aria-label="Re-check configuration">
          <RefreshCw className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {!report ? (
          <div className="space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        ) : (
          <>
            <ul className="space-y-2 text-sm">
              {items.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  {item.ok ? (
                    <CheckCircle2 className="h-4 w-4 flex-none text-green-500" />
                  ) : (
                    <CircleAlert className="h-4 w-4 flex-none text-amber-500" />
                  )}
                  <span className={item.ok ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
                </li>
              ))}
            </ul>
            <p className="rounded-lg border border-border/60 bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">
              {report.apiPingMessage} Token TTL: {Math.round(report.tokenTtlSeconds / 60)} min.
              {report.signingConfigured && report.signingKeyId ? ` Signing key: ${report.signingKeyId}.` : ""}
              {!report.signingConfigured &&
                " Playback will fail until the signing key is configured — add both env vars and restart."}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
