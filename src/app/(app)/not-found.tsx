import Link from "next/link";
import { CarFront, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppNotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl bg-white p-8 text-center ring-1 ring-line">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-mint-100 text-brand">
        <CarFront className="size-6" />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-brand/60">
        404
      </p>
      <h1 className="mt-1 text-xl font-semibold text-ink">This page took a wrong turn</h1>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-soft">
        The record you are looking for may have been deleted, archived, or the link is
        incorrect.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
          <Link href="/">
            <Home className="size-4" /> Dashboard
          </Link>
        </Button>
        <Button asChild variant="outline" className="bg-white">
          <Link href="/expenses">Browse expenses</Link>
        </Button>
      </div>
    </div>
  );
}
