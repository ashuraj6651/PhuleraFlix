"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Keyboard, Loader2, PlayCircle, RotateCcw, TriangleAlert } from "lucide-react";
import type MuxPlayerElement from "@mux/mux-player";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PlaybackSession } from "@/types";
import { cn } from "@/lib/utils";

// The Mux web component is loaded client-side only. The package exports the
// player as its default export — next/dynamic unwraps it automatically.
const MuxPlayer = dynamic(() => import("@mux/mux-player-react"), {
  ssr: false,
  loading: () => <div className="aspect-video w-full animate-pulse bg-card" aria-hidden="true" />,
});

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SAVE_INTERVAL_SEC = 10;

export type UpNextItem = { id: string; label: string; title: string; watchUrl: string };

type Props = {
  session: PlaybackSession;
  startTime: number;
  backHref: string;
  backLabel: string;
  upNext?: UpNextItem[];
  previousEpisode?: UpNextItem;
  adminOwned?: boolean;
};

export function WatchPlayer({ session, startTime, backHref, backLabel, upNext = [], previousEpisode, adminOwned }: Props) {
  const [current, setCurrent] = useState<PlaybackSession>(session);
  const playerRef = useRef<MuxPlayerElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef(0);
  const durationRef = useRef<number | null>(null);
  const lastSavedRef = useRef(-SAVE_INTERVAL_SEC);
  const [ready, setReady] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [rate, setRate] = useState(1);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [ended, setEnded] = useState(false);

  const saveProgress = useCallback(
    (completed = false, keepalive = false) => {
      const position = positionRef.current;
      if (position <= 0 && !completed) return;
      try {
        fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive,
          body: JSON.stringify({
            videoAssetId: current.videoAssetId,
            positionSec: position,
            ...(durationRef.current ? { durationSec: durationRef.current } : {}),
            ...(completed ? { completed: true } : {}),
          }),
        }).catch(() => {});
      } catch {
        /* progress saving is best-effort */
      }
    },
    [current.videoAssetId]
  );

  // Save on tab hide and unmount.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") saveProgress();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      saveProgress();
    };
  }, [saveProgress]);

  // Keyboard shortcuts (ignored while typing in inputs).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
      ) {
        return;
      }
      const p = playerRef.current;
      if (!p) return;
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          if (p.paused) p.play().catch(() => {});
          else p.pause();
          break;
        case "j":
          p.currentTime = Math.max(0, p.currentTime - 10);
          break;
        case "l":
          p.currentTime = Math.min(p.duration || Infinity, p.currentTime + 10);
          break;
        case "ArrowLeft":
          e.preventDefault();
          p.currentTime = Math.max(0, p.currentTime - 5);
          break;
        case "ArrowRight":
          e.preventDefault();
          p.currentTime = Math.min(p.duration || Infinity, p.currentTime + 5);
          break;
        case "ArrowUp":
          e.preventDefault();
          p.volume = Math.min(1, p.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          p.volume = Math.max(0, p.volume - 0.1);
          break;
        case "m":
          p.muted = !p.muted;
          break;
        case "f":
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else containerRef.current?.requestFullscreen().catch(() => {});
          break;
        case "p": {
          const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
          setRate(next);
          p.playbackRate = next;
          toast.success(`Speed ${next}×`);
          break;
        }
        case "?":
          setShowShortcuts((s) => !s);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rate]);

  const refreshSession = async () => {
    setRefreshing(true);
    setPlayerError(null);
    try {
      const res = await fetch(`/api/playback/${current.videoAssetId}`);
      const json = await res.json();
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!res.ok || !json.ok) {
        setPlayerError(json.error || "Could not refresh playback.");
        return;
      }
      setCurrent(json.data as PlaybackSession);
      setReady(false);
      lastSavedRef.current = -SAVE_INTERVAL_SEC;
    } catch {
      setPlayerError("Network error while refreshing playback.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3 px-4 sm:px-0">
        <Link
          href={backHref}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-foreground/90 transition-colors hover:bg-secondary/70"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
        </Link>
        {adminOwned && (
          <Badge variant="outline" className="border-primary/50 text-primary">
            Draft preview — admins only
          </Badge>
        )}
        <div className="ml-auto flex items-center gap-2">
          {/* Playback speed */}
          <div className="hidden items-center gap-1 rounded-full bg-secondary p-1 sm:flex" role="group" aria-label="Playback speed">
            {RATES.map((r) => (
              <button
                key={r}
                onClick={() => {
                  setRate(r);
                  if (playerRef.current) playerRef.current.playbackRate = r;
                }}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
                  rate === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                aria-pressed={rate === r}
              >
                {r}×
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Keyboard shortcuts"
            onClick={() => setShowShortcuts((s) => !s)}
            className="hidden sm:inline-flex"
          >
            <Keyboard className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Player */}
      <div ref={containerRef} className="relative overflow-hidden bg-black sm:rounded-2xl">
        {!ready && !playerError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60">
            <div className="flex flex-col items-center gap-3 text-white/80">
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
              <p className="text-xs font-medium uppercase tracking-widest">Preparing your stream…</p>
            </div>
          </div>
        )}

        <MuxPlayer
          key={`${current.playbackId}-${current.playbackToken ?? "public"}`}
          ref={playerRef}
          className="aspect-video w-full"
          playbackId={current.playbackId}
          tokens={current.playbackToken ? { playback: current.playbackToken } : undefined}
          poster={current.posterUrl ?? undefined}
          title={current.title}
          startTime={startTime > 0 ? startTime : undefined}
          autoPlay
          playsInline
          streamType="on-demand"
          accentColor="#DDB66B"
          onCanPlay={() => setReady(true)}
          onTimeUpdate={(e) => {
            const p = e.target as MuxPlayerElement;
            positionRef.current = p.currentTime || 0;
            if (Number.isFinite(p.duration) && p.duration > 0) durationRef.current = p.duration;
            const now = performance.now();
            if (now - lastSavedRef.current >= SAVE_INTERVAL_SEC * 1000) {
              lastSavedRef.current = now;
              saveProgress();
            }
          }}
          onPause={() => saveProgress()}
          onEnded={() => {
            saveProgress(true);
            setEnded(true);
            toast.success("Finished! 🎬");
          }}
          onError={(e) => {
            setReady(false);
            const detail = (e as CustomEvent).detail as { message?: string } | undefined;
            setPlayerError(
              detail?.message ||
                "Playback failed. The secure token may have expired, or this playback ID is not playable."
            );
          }}
        />

        {playerError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 p-6">
            <div className="flex max-w-md flex-col items-center gap-4 text-center">
              <TriangleAlert className="h-10 w-10 text-destructive" />
              <h2 className="text-lg font-bold text-white">Playback error</h2>
              <p className="text-sm leading-relaxed text-white/70">{playerError}</p>
              <div className="flex gap-3">
                <Button onClick={refreshSession} disabled={refreshing} className="gap-2 rounded-full">
                  {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                  Retry with a fresh token
                </Button>
                <Link href={backHref}>
                  <Button variant="secondary" className="rounded-full">Go back</Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Title + description row */}
      <div className="flex items-start justify-between gap-4 px-4 sm:px-0">
        <div className="flex items-center gap-2">
          <PlayCircle className="h-5 w-5 text-primary" />
          <h1 className="text-base font-bold sm:text-lg">{current.title}</h1>
        </div>
        {current.expiresAt && <p className="text-[11px] text-muted-foreground">Secure playback · expires {new Date(current.expiresAt).toLocaleTimeString()}</p>}
      </div>

      {(previousEpisode || upNext[0]) && <div className="flex flex-wrap gap-2 px-4 sm:px-0">
        {previousEpisode && <Link href={previousEpisode.watchUrl}><Button variant="secondary">Previous Episode</Button></Link>}
        {upNext[0] && <Link href={upNext[0].watchUrl}><Button>Next Episode <span className="ml-1">→</span></Button></Link>}
      </div>}

      {ended && upNext[0] && <div className="mx-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 sm:mx-0">
        <div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Up next</p><p className="mt-1 font-semibold">{upNext[0].label} · {upNext[0].title}</p></div>
        <Link href={upNext[0].watchUrl}><Button className="rounded-full">Watch next episode <span className="ml-2">→</span></Button></Link>
      </div>}

      {/* Shortcuts */}
      {showShortcuts && (
        <div className="mx-4 rounded-xl border border-border/60 bg-card/70 p-4 text-sm sm:mx-0">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Keyboard shortcuts
          </h2>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-muted-foreground sm:grid-cols-3">
            <li><kbd className="kbd">Space</kbd> / <kbd className="kbd">K</kbd> — play/pause</li>
            <li><kbd className="kbd">J</kbd> / <kbd className="kbd">L</kbd> — ±10s</li>
            <li><kbd className="kbd">←</kbd>/<kbd className="kbd">→</kbd> — ±5s</li>
            <li><kbd className="kbd">↑</kbd>/<kbd className="kbd">↓</kbd> — volume</li>
            <li><kbd className="kbd">M</kbd> — mute</li>
            <li><kbd className="kbd">F</kbd> — fullscreen</li>
            <li><kbd className="kbd">P</kbd> — playback speed</li>
            <li><kbd className="kbd">?</kbd> — hide/show this</li>
          </ul>
        </div>
      )}

      {/* Up next */}
      {upNext.length > 0 && (
        <div className="px-4 sm:px-0">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-muted-foreground">
            Up next in this season
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upNext.map((ep) => (
              <Link
                key={ep.id}
                href={ep.watchUrl}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/70 p-3 transition-colors hover:border-primary/40 hover:bg-card"
              >
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-primary/15 text-primary">
                  <PlayCircle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary">{ep.label}</p>
                  <p className="truncate text-sm font-medium">{ep.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
