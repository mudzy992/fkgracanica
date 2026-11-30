import { PublicText } from './PublicText';

export function RouteLoadingSkeleton({
  bsLabel = 'Učitavanje sadržaja…',
  enLabel = 'Loading content…',
}: {
  bsLabel?: string;
  enLabel?: string;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto min-h-[60vh] w-full max-w-6xl px-4 py-12 text-text sm:px-6"
    >
      <span className="sr-only">
        <PublicText bs={bsLabel} en={enLabel} />
      </span>
      <div className="space-y-6 motion-safe:animate-pulse">
        <div className="h-9 w-2/5 max-w-xs rounded-xl bg-surface-deep" />
        <div className="h-4 w-3/5 max-w-md rounded-lg bg-surface-deep" />
        <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-48 rounded-2xl border border-border bg-surface" />
          <div className="h-48 rounded-2xl border border-border bg-surface" />
          <div className="hidden h-48 rounded-2xl border border-border bg-surface lg:block" />
        </div>
      </div>
    </main>
  );
}
