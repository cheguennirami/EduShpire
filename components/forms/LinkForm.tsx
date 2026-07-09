"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Select, Button } from "@/components/ui";

export default function LinkForm({
  parents,
  students,
}: {
  parents: { id: string; full_name: string }[];
  students: { id: string; full_name: string }[];
}) {
  const { t } = useI18n();
  const [parent_id, setParent] = useState(parents[0]?.id ?? "");
  const [student_id, setStudent] = useState(students[0]?.id ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    const res = await fetch("/api/admin/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parent_id, student_id }),
    });
    setLoading(false);
    if (!res.ok) {
      setErr((await res.json()).error ?? "error");
      return;
    }
    setMsg("link_created");
  }

  if (!parents.length || !students.length)
    return <p className="text-sm text-slate-500">No parents/students yet.</p>;

  return (
    <Card>
      <h3 className="mb-3 font-semibold">Lier parent → étudiant</h3>
      <form onSubmit={submit} className="space-y-3">
        <Select value={parent_id} onChange={(e) => setParent(e.target.value)}>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name}
            </option>
          ))}
        </Select>
        <Select value={student_id} onChange={(e) => setStudent(e.target.value)}>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </Select>
        {err && <p className="text-sm text-red-600">{err}</p>}
        {msg && <p className="text-sm text-green-600">✓ {msg}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "…" : t("submit")}
        </Button>
      </form>
    </Card>
  );
}
