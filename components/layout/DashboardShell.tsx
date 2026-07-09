"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-client";
import { useI18n } from "@/lib/i18n";
import Sidebar from "./Sidebar";
import { Avatar } from "@/components/ui";
import { Menu, LogOut, Languages } from "lucide-react";
import type { Role } from "@/lib/types";

export default function DashboardShell({
  fullName,
  role,
  email,
  children,
}: {
  fullName: string | null;
  role: Role;
  email: string | null;
  children: React.ReactNode;
}) {
  const { t, locale, setLocale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logout() {
    await supabaseBrowser.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen lg:pl-64">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-mesh opacity-60" />
      <Sidebar role={role} open={open} onClose={() => setOpen(false)} />

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-100 bg-white/80 px-4 py-3 backdrop-blur-xl lg:px-8">
        <div className="flex items-center gap-3">
          <button
            className="rounded-xl p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-base font-bold text-ink-900">
              {t("dashboard")}
            </h1>
            <p className="hidden text-xs text-ink-400 sm:block">
              {fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setLocale(locale === "FR" ? "EN" : "FR")}
            className="flex items-center gap-1.5 rounded-xl border border-ink-200 px-2.5 py-1.5 text-xs font-semibold text-ink-600 transition hover:bg-ink-50"
          >
            <Languages className="h-4 w-4" />
            {locale}
          </button>
          <div className="hidden items-center gap-2 rounded-xl border border-ink-100 bg-white px-2 py-1 sm:flex">
            <Avatar name={fullName ?? email ?? "U"} />
            <div className="pr-1">
              <p className="text-xs font-semibold text-ink-900">
                {fullName}
              </p>
              <p className="text-[11px] text-ink-400">{role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-xl bg-ink-100 px-3 py-2 text-xs font-semibold text-ink-700 transition hover:bg-ink-200"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{t("logout")}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8">{children}</main>
    </div>
  );
}
