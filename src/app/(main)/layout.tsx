import type { Metadata } from "next";
import { requirePageUser } from "@/lib/permissions";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = {
  title: { default: "PhuleraFlix", template: "%s · PhuleraFlix" },
};

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role === "ADMIN" ? "ADMIN" : "USER",
        }}
      />
      <main className="flex-1">{children}</main>
      <footer className="mt-auto border-t border-border/60 bg-card/30">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p className="font-semibold uppercase tracking-[0.22em] text-foreground/70">
            Phulera<span className="text-primary">Flix</span>
          </p>
          <p>Private streaming · invited members only · only content we own or have permission to host.</p>
        </div>
      </footer>
    </div>
  );
}
