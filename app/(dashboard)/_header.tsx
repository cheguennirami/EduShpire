"use client";

import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui";

export default function DashboardHeader({
  fullName,
  role,
}: {
  fullName: string | null;
  role: string;
}) {
  const { t, locale, setLocale } = useI18n();
  const router = useRouter();

  async function logout() {
    await supabaseBrowser.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
      <div className="flex items-center gap-3">
        <span className="text-lg font-bold text-brand-700">{t("appName")}</span>
        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700">
          {role}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden text-sm text-slate-600 sm:inline">
          {fullName}
        </span>
        <button
          onClick={() => setLocale(locale === "FR" ? "EN" : "FR")}
          className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium"
        >
          {locale === "FR" ? "EN" : "FR"}
        </button>
        <Button variant="secondary" onClick={logout}>
          {t("logout")}
        </Button>
      </div>
    </header>
  );
}
