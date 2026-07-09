import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHero({
  title,
  subtitle,
  icon,
  accent = "brand",
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  accent?: "brand" | "violet" | "emerald" | "amber";
}) {
  const accents: Record<string, string> = {
    brand: "from-brand-500 to-brand-400",
    violet: "from-violet-500 to-violet-400",
    emerald: "from-emerald-500 to-emerald-400",
    amber: "from-amber-500 to-amber-400",
  };
  return (
    <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 to-ink-800 p-6 text-white shadow-card sm:p-8">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-500/30 blur-3xl" />
      <div className="absolute -bottom-12 right-24 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="relative flex items-center gap-4">
        {icon && (
          <div
            className={cn(
              "flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-glow",
              accents[accent]
            )}
          >
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 max-w-xl text-sm text-white/70">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}
