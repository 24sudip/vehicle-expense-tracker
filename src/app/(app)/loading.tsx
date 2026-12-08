import { Skeleton } from "@/components/ui/skeleton";

export default function AppLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24 bg-mint-100" />
        <Skeleton className="h-8 w-64 bg-mint-100" />
        <Skeleton className="h-3.5 w-96 max-w-full bg-mint-100/70" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-24 rounded-2xl bg-white ring-1 ring-line" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <Skeleton className="h-80 rounded-2xl bg-white ring-1 ring-line xl:col-span-8" />
        <Skeleton className="h-80 rounded-2xl bg-white ring-1 ring-line xl:col-span-4" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
