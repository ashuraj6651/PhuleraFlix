import Link from "next/link";
import { ArrowRight, Play, Tv } from "lucide-react";
import { requirePageUser } from "@/lib/permissions";
import { getHomepageData } from "@/services/movie.service";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requirePageUser();
  const data = await getHomepageData(user.id);
  const featured = data.featured[0] ?? (data.series[0] ? {
    ...data.series[0], description: null, watchUrl: null,
  } : null);
  const series = featured ? data.series.find((item) => item.id === featured.id) ?? featured : undefined;

  if (!featured) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <Tv className="h-12 w-12 text-primary" />
        <p className="mt-5 text-xs font-semibold uppercase tracking-[.3em] text-primary">PhuleraFlix Original</p>
        <h1 className="mt-3 text-3xl font-bold">Your next story is coming soon</h1>
        <p className="mt-3 text-muted-foreground">The series catalog is being prepared.</p>
        {user.role === "ADMIN" && <Link href="/admin/content" className="mt-6"><Button>Open series manager</Button></Link>}
      </div>
    );
  }

  return (
    <div className="pb-16">
      <section className="relative isolate min-h-[500px] overflow-hidden sm:min-h-[590px] lg:min-h-[640px]">
        {featured.backdropUrl && <img src={featured.backdropUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#0d0d10_0%,rgba(13,13,16,.86)_34%,rgba(13,13,16,.16)_100%),linear-gradient(0deg,#0d0d10_0%,transparent_62%)]" />
        <div className="mx-auto flex min-h-[500px] max-w-7xl items-end px-5 pb-12 pt-20 sm:min-h-[590px] sm:px-8 sm:pb-16 sm:pt-20 lg:min-h-[640px]">
          <div className="max-w-2xl">
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.28em] text-primary"><span className="h-px w-8 bg-primary" /> PhuleraFlix Original Series</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-6xl lg:text-7xl">{featured.title}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-white/75">
              {featured.releaseYear && <span>{featured.releaseYear}</span>}
              <span className="h-1 w-1 rounded-full bg-primary" />
              <span>{featured.genres.slice(0, 2).join(" · ") || "Drama"}</span>
              <span className="rounded border border-white/25 px-2 py-0.5 text-[10px] uppercase tracking-widest">Series</span>
            </div>
            {featured.description && <p className="mt-5 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">{featured.description}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              {featured.watchUrl ? <Link href={featured.watchUrl}><Button size="lg" className="gap-2 rounded-full px-7 font-bold"><Play className="h-4 w-4 fill-current" /> Watch Now</Button></Link> : <Link href={`/title/${featured.id}`}><Button size="lg" className="gap-2 rounded-full px-7 font-bold"><Play className="h-4 w-4 fill-current" /> Explore Series</Button></Link>}
              <Link href={`/title/${featured.id}`}><Button size="lg" variant="secondary" className="gap-2 rounded-full bg-white/10 px-6 backdrop-blur hover:bg-white/20">Series Details <ArrowRight className="h-4 w-4" /></Button></Link>
            </div>
          </div>
        </div>
      </section>

      {series && <section className="mx-auto -mt-3 max-w-7xl px-5 sm:px-8">
        <div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.25em] text-primary">Now streaming</p><h2 className="mt-2 text-3xl font-extrabold leading-tight text-white">The Series</h2></div></div>
        <Link href={`/title/${series.id}`} className="group flex max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-card/70 transition hover:border-primary/50 sm:flex-row">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary sm:aspect-auto sm:h-48 sm:w-80">{series.posterUrl && <img src={series.posterUrl} alt={`${series.title} poster`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}</div>
          <div className="flex flex-1 flex-col justify-center p-5 sm:p-7"><p className="text-xs font-semibold uppercase tracking-widest text-primary">{series.releaseYear ?? ""} · {series.genres.slice(0, 2).join(" / ")}</p><h3 className="mt-2 text-xl font-bold">{series.title}</h3><p className="mt-3 text-sm text-muted-foreground">Discover every season and episode.</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">View series <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></div>
        </Link>
      </section>}
    </div>
  );
}
