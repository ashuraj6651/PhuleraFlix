import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Ambient cinematic background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,hsl(39.5_63%_64%/0.10),transparent)]"
      />
      <div className="absolute top-8 left-1/2 -translate-x-1/2">
        <Logo />
      </div>
      <div className="relative z-10 w-full max-w-md">{children}</div>
      <p className="absolute bottom-6 text-center text-xs text-muted-foreground">
        Private platform · invited members only
      </p>
    </div>
  );
}
