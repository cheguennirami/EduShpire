"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Button, Badge } from "@/components/ui";

export default function AttendanceRoll({
  sessionId,
  students,
}: {
  sessionId: string;
  students: { id: string; full_name: string }[];
}) {
  const { t } = useI18n();
  const [present, setPresent] = useState<Record<string, boolean>>(
    Object.fromEntries(students.map((s) => [s.id, true]))
  );
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setErr(null);
    setLoading(true);
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        records: students.map((s) => ({
          student_id: s.id,
          present: present[s.id],
        })),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      setErr((await res.json()).error ?? "error");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("attendance")}</h3>
      <ul className="mb-3 space-y-2">
        {students.map((s) => (
          <li
            key={s.id}
            className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
          >
            <span className="text-sm">{s.full_name}</span>
            <button
              type="button"
              onClick={() => setPresent({ ...present, [s.id]: !present[s.id] })}
            >
              <Badge tone={present[s.id] ? "green" : "red"}>
                {present[s.id] ? "✓" : "✗"}
              </Badge>
            </button>
          </li>
        ))}
      </ul>
      {err && <p className="mb-2 text-sm text-red-600">{err}</p>}
      <Button onClick={submit} disabled={loading} className="w-full">
        {saved ? "✓" : loading ? "…" : t("submit")}
      </Button>
    </Card>
  );
}
