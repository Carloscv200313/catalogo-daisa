"use client";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: ErrorProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl items-center px-4 py-8 sm:px-6">
      <section className="w-full rounded-[2rem] border border-[rgba(120,85,60,0.18)] bg-[rgba(255,251,245,0.92)] p-8 shadow-[0_28px_80px_rgba(92,55,28,0.12)]">
        <div className="inline-flex rounded-full border border-[rgba(194,65,12,0.24)] bg-[rgba(255,237,213,0.72)] px-3 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--color-accent)]">
          Error
        </div>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--color-foreground)]">
          Ocurrió un problema cargando la aplicación
        </h1>
        <p className="mt-4 text-sm leading-7 text-[var(--color-muted)]">
          {error.message || "Intenta recargar la página."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-strong)]"
        >
          Reintentar
        </button>
      </section>
    </main>
  );
}
