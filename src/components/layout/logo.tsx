import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("h-7 w-7", className)}>
      <rect width="64" height="64" rx="14" fill="#1D1D24" />
      <rect x="14" y="12" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.85" />
      <rect x="14" y="22" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.6" />
      <rect x="14" y="32" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.85" />
      <rect x="14" y="42" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.6" />
      <rect x="47.5" y="12" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.6" />
      <rect x="47.5" y="22" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.85" />
      <rect x="47.5" y="32" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.6" />
      <rect x="47.5" y="42" width="2.5" height="6" rx="1" fill="#DDB66B" opacity="0.85" />
      <path
        d="M25 48V16h12.5c6.4 0 10.5 3.9 10.5 9.6S43.9 35.3 37.5 35.3H31V48h-6Zm6-13.6h6c3.1 0 5-1.6 5-4.5s-1.9-4.5-5-4.5h-6v9Z"
        fill="#DDB66B"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("group inline-flex items-center gap-2.5 select-none", className)}
      aria-label="PhuleraFlix home"
    >
      <LogoMark className="h-7 w-7 transition-transform group-hover:scale-105" />
      <span className="text-lg sm:text-xl font-extrabold uppercase tracking-[0.22em] leading-none">
        <span className="text-foreground">Phulera</span>
        <span className="text-primary">Flix</span>
      </span>
    </Link>
  );
}
