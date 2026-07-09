"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Link2,
  Wallet,
  FileText,
  MessageSquare,
  CalendarDays,
  BarChart3,
  Baby,
  GraduationCap,
  Home,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

type Item = { id: string; label: string; icon: LucideIcon };

const NAV: Record<Role, Item[]> = {
  admin: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "users", label: "Utilisateurs", icon: Users },
    { id: "courses", label: "Cours", icon: BookOpen },
    { id: "links", label: "Liens", icon: Link2 },
    { id: "payments", label: "Paiements", icon: Wallet },
  ],
  professeur: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "sessions", label: "Séances", icon: CalendarDays },
    { id: "progress", label: "Progrès", icon: BarChart3 },
    { id: "payments", label: "Paiements", icon: Wallet },
    { id: "docs", label: "Documents", icon: FileText },
  ],
  parent: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "kids", label: "Mes enfants", icon: Baby },
    { id: "payments", label: "Paiements", icon: Wallet },
  ],
  etudiant: [
    { id: "overview", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "progress", label: "Progrès", icon: GraduationCap },
    { id: "docs", label: "Documents", icon: FileText },
  ],
};

export default function Sidebar({
  role,
  open,
  onClose,
}: {
  role: Role;
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const items = NAV[role] ?? [];
  const [active, setActive] = useState(items[0]?.id);

  // Scroll-spy: highlight the section currently in view.
  useEffect(() => {
    const onScroll = () => {
      let current = items[0]?.id;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= 140) current = it.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  const go = (id: string) => {
    setActive(id);
    onClose();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink-100 bg-white p-4 transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Link href="/" className="mb-6 flex items-center gap-2 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow">
            <Home className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight gradient-text">
            EduSphere
          </span>
        </Link>

        <nav className="flex-1 space-y-1">
          {items.map((item) => {
            const isActive = active === item.id && pathname === `/${role}`;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition",
                  isActive
                    ? "text-brand-700"
                    : "text-ink-500 hover:bg-ink-50 hover:text-ink-900"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl bg-brand-100"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon className="relative z-10 h-5 w-5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rounded-2xl bg-brand-gradient p-4 text-white shadow-glow">
          <p className="text-sm font-semibold">Cours particuliers</p>
          <p className="mt-1 text-xs text-white/80">
            Plateforme multi-tenant sécurisée
          </p>
        </div>
      </aside>
    </>
  );
}
