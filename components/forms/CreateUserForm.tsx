"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Input, Select, Button } from "@/components/ui";
import { ROLES } from "@/lib/types";

export default function CreateUserForm() {
  const { t } = useI18n();
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    phone: "",
    role: "etudiant" as (typeof ROLES)[number],
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json();
      setErr(j.error ?? "error");
      return;
    }
    setMsg("created");
    setForm({ email: "", password: "", full_name: "", phone: "", role: "etudiant" });
  }

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("createUser")}</h3>
      <form onSubmit={submit} className="space-y-3">
        <Input
          placeholder={t("email")}
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <Input
          placeholder={t("password")}
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        <Input
          placeholder={t("fullName")}
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          required
        />
        <Input
          placeholder={t("phone")}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <Select
          value={form.role}
          onChange={(e) =>
            setForm({ ...form, role: e.target.value as (typeof ROLES)[number] })
          }
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
        {err && <p className="text-sm text-red-600">{err}</p>}
        {msg && <p className="text-sm text-green-600">✓ {t("createUser")}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "…" : t("submit")}
        </Button>
      </form>
    </Card>
  );
}
