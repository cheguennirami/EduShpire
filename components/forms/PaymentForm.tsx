"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Input, Select, Button } from "@/components/ui";

export default function PaymentForm({
  students,
}: {
  students: { id: string; full_name: string }[];
}) {
  const { t } = useI18n();
  const [student_id, setStudent] = useState(students[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_id,
        amount: Number(amount),
        period,
        status: "en_attente",
      }),
    });
    setLoading(false);
    if (!res.ok) {
      setErr((await res.json()).error ?? "error");
      return;
    }
    setMsg("saved");
    setAmount("");
    setPeriod("");
  }

  if (!students.length)
    return <p className="text-sm text-slate-500">No students.</p>;

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("payments")}</h3>
      <form onSubmit={submit} className="space-y-3">
        <Select value={student_id} onChange={(e) => setStudent(e.target.value)}>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </Select>
        <Input
          placeholder="amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <Input
          placeholder="period (ex: Octobre 2026)"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          required
        />
        {err && <p className="text-sm text-red-600">{err}</p>}
        {msg && <p className="text-sm text-green-600">✓ {msg}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "…" : t("submit")}
        </Button>
      </form>
    </Card>
  );
}
