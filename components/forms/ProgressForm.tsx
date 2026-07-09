"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Input, Select, Button } from "@/components/ui";

export default function ProgressForm({
  studentId,
  courses,
}: {
  studentId: string;
  courses: { id: string; subject: string }[];
}) {
  const { t } = useI18n();
  const [course_id, setCourse] = useState(courses[0]?.id ?? "");
  const [entry_type, setType] = useState("note");
  const [score, setScore] = useState("");
  const [max_score, setMax] = useState("");
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    const res = await fetch(`/api/students/${studentId}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_id,
        entry_type,
        score: score ? Number(score) : null,
        max_score: max_score ? Number(max_score) : null,
        comment: comment || null,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      setErr((await res.json()).error ?? "error");
      return;
    }
    setMsg("saved");
    setScore("");
    setMax("");
    setComment("");
  }

  if (!courses.length)
    return <p className="text-sm text-slate-500">No courses.</p>;

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("progress")}</h3>
      <form onSubmit={submit} className="space-y-3">
        <Select value={course_id} onChange={(e) => setCourse(e.target.value)}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.subject}
            </option>
          ))}
        </Select>
        <Select value={entry_type} onChange={(e) => setType(e.target.value)}>
          <option value="note">note</option>
          <option value="devoir">devoir</option>
          <option value="observation">observation</option>
        </Select>
        <div className="flex gap-2">
          <Input
            placeholder="score"
            type="number"
            value={score}
            onChange={(e) => setScore(e.target.value)}
          />
          <Input
            placeholder="max"
            type="number"
            value={max_score}
            onChange={(e) => setMax(e.target.value)}
          />
        </div>
        <Input
          placeholder={t("comment") ?? "comment"}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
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
