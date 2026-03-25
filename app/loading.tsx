export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <section className="h-72 animate-pulse rounded-[2rem] border border-[rgba(120,85,60,0.18)] bg-[rgba(255,251,245,0.72)]" />
      <section className="h-24 animate-pulse rounded-[1.75rem] border border-[rgba(120,85,60,0.18)] bg-[rgba(255,251,245,0.72)]" />
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-[420px] animate-pulse rounded-[1.75rem] border border-[rgba(120,85,60,0.18)] bg-[rgba(255,251,245,0.72)]"
          />
        ))}
      </section>
    </main>
  );
}
