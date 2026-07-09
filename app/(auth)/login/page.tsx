"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-client";
import { useI18n } from "@/lib/i18n";
import { motion } from "framer-motion";
import { Input, Button } from "@/components/ui";
import { GraduationCap, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { data, error: err } = await supabaseBrowser.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (err) {
      setError("Identifiants invalides");
      return;
    }
    const role = data.user?.app_metadata?.role;
    router.push(role ? `/${role}` : "/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-brand-gradient lg:block">
        <div className="absolute inset-0 bg-mesh" />
        <motion.div
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -left-10 top-24 h-40 w-40 rounded-full bg-white/10 blur-2xl"
        />
        <motion.div
          animate={{ y: [0, 18, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-24 right-10 h-56 w-56 rounded-3xl bg-white/10 blur-3xl"
        />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="text-2xl font-extrabold">EduSphere</span>
          </div>
          <div>
            <h2 className="text-4xl font-bold leading-tight">
              La plateforme des
              <br /> cours particuliers
            </h2>
            <p className="mt-4 max-w-md text-white/80">
              Suivi des présences, progrès, paiements et messagerie — en toute
              sécurité, multi-établissements.
            </p>
            <div className="mt-8 flex items-center gap-2 text-sm text-white/90">
              <ShieldCheck className="h-5 w-5" />
              Isolation multi-tenant & RBAC estampillés RLS
            </div>
          </div>
          <p className="text-sm text-white/60">© {new Date().getFullYear()} EduSphere</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col items-center justify-center bg-ink-50 p-6 lg:w-1/2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-gradient text-white">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="text-2xl font-extrabold gradient-text">EduSphere</span>
          </div>

          <h1 className="text-2xl font-bold text-ink-900">{t("login")}</h1>
          <p className="mb-6 mt-1 text-sm text-ink-500">
            Accédez à votre espace sécurisé.
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-400" />
              <Input
                type="email"
                required
                placeholder={t("email")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-400" />
              <Input
                type="password"
                required
                placeholder={t("password")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9"
              />
            </div>
            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600"
              >
                {error}
              </motion.p>
            )}
            <Button type="submit" loading={loading} className="w-full">
              {t("login")}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
