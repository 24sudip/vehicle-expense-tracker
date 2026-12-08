import Link from "next/link";
import {
  ArrowRight,
  Database,
  Fuel,
  Gauge,
  Heart,
  ReceiptText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { BrandMark } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";

export const metadata = { title: "About" };

const FEATURES = [
  {
    icon: ReceiptText,
    title: "One expense ledger",
    body: "Fuel fills and maintenance are linked to a single canonical expense — never counted twice.",
  },
  {
    icon: Fuel,
    title: "Real mileage math",
    body: "Efficiency comes from full-tank segments. Partial fills, resets and EV energy are handled honestly.",
  },
  {
    icon: Gauge,
    title: "Odometer history",
    body: "Readings come from your records and manual corrections, so distance stays consistent.",
  },
  {
    icon: ShieldCheck,
    title: "Local & private",
    body: "SQLite on this machine, no accounts, no cloud. The server binds to 127.0.0.1 only.",
  },
  {
    icon: Database,
    title: "Safe backups",
    body: "ZIP backups with a consistent snapshot and uploads, validated before any restore.",
  },
  {
    icon: Sparkles,
    title: "Honest scope",
    body: "No push notifications, cloud sync, dark mode or native PDF/XLSX export in this build.",
  },
];

export default function AboutPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="About"
        title="DriveLedger"
        description="A local-first vehicle expense tracker built for one person and one desktop."
        actions={
          <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
            <Link href="/">
              Go to dashboard <ArrowRight className="size-4" />
            </Link>
          </Button>
        }
      />

      <div className="overflow-hidden rounded-3xl bg-brand p-6 text-white ring-1 ring-brand-deep/40">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <BrandMark />
            <p className="max-w-xl text-sm leading-relaxed text-mint-100/80">
              Track fuel, maintenance and running costs across every vehicle you own.
              Everything is calculated from the records you enter, in BDT and kilometres
              by default.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center sm:shrink-0">
            <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-[10px] uppercase tracking-wide text-mint-100/70">Storage</p>
              <p className="mt-1 text-sm font-semibold">Local SQLite</p>
            </div>
            <div className="rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
              <p className="text-[10px] uppercase tracking-wide text-mint-100/70">Network</p>
              <p className="mt-1 text-sm font-semibold">127.0.0.1</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div key={feature.title} className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <span className="flex size-9 items-center justify-center rounded-xl bg-mint-100 text-brand">
                <Icon className="size-4.5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">{feature.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-soft">{feature.body}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-7"
          title="How the numbers work"
          description="Short, plain-language rules the app follows."
        >
          <ul className="space-y-2.5 text-xs leading-relaxed text-slate-soft">
            <li>
              <span className="font-semibold text-ink">Fuel efficiency</span> is only
              calculated between two full tanks. Partial fills inside a segment are
              included, and a reset starts a new segment.
            </li>
            <li>
              <span className="font-semibold text-ink">Distance</span> is derived from
              odometer readings in your records. If there are not two readings in a
              period, distance shows as unavailable rather than a guess.
            </li>
            <li>
              <span className="font-semibold text-ink">Cost per km</span> uses running
              expenses only. The purchase price appears in ownership cost, never as an
              expense.
            </li>
            <li>
              <span className="font-semibold text-ink">Money</span> is stored as exact
              minor units, so totals do not drift from rounding.
            </li>
            <li>
              <span className="font-semibold text-ink">Reminders</span> are derived live
              from schedules and expiry dates — nothing is pushed or emailed.
            </li>
          </ul>
        </SectionCard>

        <SectionCard
          className="xl:col-span-5"
          title="Built with"
          description="A deliberately small, boring stack."
        >
          <div className="flex flex-wrap gap-1.5">
            {[
              "Next.js",
              "React",
              "TypeScript",
              "Prisma",
              "SQLite",
              "Tailwind CSS",
              "shadcn/ui",
              "Recharts",
              "React Hook Form",
              "Zod",
              "Lucide",
            ].map((item) => (
              <span
                key={item}
                className="rounded-full bg-canvas px-2.5 py-1 text-[11px] font-medium text-slate-soft ring-1 ring-line"
              >
                {item}
              </span>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-mint-50 px-3 py-2.5 text-[11px] leading-relaxed text-brand/80">
            <Heart className="mt-0.5 size-3.5 shrink-0" />
            Designed as a single-user desktop app. A Tauri shell can wrap the same local
            server later without changing the data model.
          </p>
        </SectionCard>
      </div>

      <p className="text-center text-[11px] text-slate-soft">
        DriveLedger · Version 0.1.0 · Your data stays on this device.
      </p>
    </div>
  );
}
