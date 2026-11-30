/** Instant shell while a program page streams in (keeps URL data behind Suspense). */
export default function ProgramLoading() {
  return (
    <main id="main" aria-busy="true" className="flex-1">
      <div className="border-b border-border">
        <div className="mx-auto max-w-6xl animate-pulse px-5 pt-10 pb-20">
          <div className="h-3 w-64 rounded bg-card" />
          <div className="mt-12 size-14 rounded-sm bg-card" />
          <div className="mt-6 h-14 w-3/4 max-w-2xl rounded bg-card" />
          <div className="mt-4 h-6 w-1/2 rounded bg-card" />
          <div className="mt-6 h-20 w-full max-w-3xl rounded bg-card" />
        </div>
      </div>
    </main>
  );
}
