"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintReportButton() {
  return (
    <Button
      type="button"
      variant="outline"
      className="gap-1.5 bg-white print:hidden"
      onClick={() => window.print()}
    >
      <Printer className="size-4" /> Print / Save PDF
    </Button>
  );
}
