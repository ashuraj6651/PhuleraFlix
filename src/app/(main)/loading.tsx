export default function MainLoading() {
  return (
    <main
      aria-label="Loading page"
      aria-busy="true"
      className="mx-auto min-h-[75vh] w-full max-w-7xl animate-pulse px-5 py-10 sm:px-8"
    >
      <div className="h-3 w-36 rounded bg-white/10" />
      <div className="mt-5 h-10 max-w-xl rounded bg-white/10 sm:h-14" />
      <div className="mt-4 h-4 max-w-2xl rounded bg-white/10" />
      <div className="mt-2 h-4 max-w-lg rounded bg-white/10" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="overflow-hidden rounded-2xl border border-white/10">
            <div className="aspect-video bg-white/10" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-2/3 rounded bg-white/10" />
              <div className="h-3 w-full rounded bg-white/10" />
              <div className="h-3 w-4/5 rounded bg-white/10" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
