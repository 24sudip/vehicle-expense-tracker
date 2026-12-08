"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl bg-white p-8 text-center ring-1 ring-line">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#FDE8E8] text-[#B23A3A]">
        <AlertTriangle className="size-6" />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-ink">Something went wrong</h1>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-slate-soft">
        This page could not load. Your data is stored locally and is not affected. Try
        again, or return to the dashboard.
      </p>
      {error.digest ? (
        <p className="mt-2 rounded-full bg-canvas px-3 py-1 text-[10px] text-slate-soft">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={reset} className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
          <RotateCcw className="size-4" /> Try again
        </Button>
        <Button asChild variant="outline" className="bg-white">
          <Link href="/">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
