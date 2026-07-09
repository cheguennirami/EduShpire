"use client";

import { useState } from "react";
import { Card, Select, Badge } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import StudentCharts from "@/components/dashboard/StudentCharts";
import MessageComposer from "@/components/forms/MessageComposer";
import AttendanceToasts from "@/components/dashboard/AttendanceToasts";

type ChildData = {
  id: string;
  full_name: string;
  progress: {
    id: string;
    course_id: string;
    entry_type: string;
    score: number | null;
    max_score: number | null;
    comment: string | null;
    created_at: string;
  }[];
  attendanceRate: number;
  subjectAverages: { subject: string; average: number }[];
  payments: { id: string; amount: number; period: string; status: string }[];
};

export default function ParentChildrenView({
  children,
  teachers,
  studentIds,
  names,
  meId,
}: {
  children: ChildData[];
  teachers: { id: string; full_name: string }[];
  studentIds: string[];
  names: Record<string, string>;
  meId: string;
}) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  const child = children[idx];

  const dueTotal = (child?.payments ?? [])
    .filter((p) => p.status !== "paye")
    .reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <AttendanceToasts studentIds={studentIds} names={names} />

      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">Espace Parent</h1>
        <Select
          className="w-64"
          value={idx}
          onChange={(e) => setIdx(Number(e.target.value))}
        >
          {children.map((c, i) => (
            <option key={c.id} value={i}>
              {c.full_name}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-sm text-slate-500">À payer</p>
          <p className="text-3xl font-bold text-red-600">{dueTotal}€</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">{t("attendanceRate")}</p>
          <p className="text-3xl font-bold text-brand-700">
            {Math.round(child?.attendanceRate ?? 0)}%
          </p>
        </Card>
      </div>

      {child && (
        <StudentCharts
          progress={child.progress}
          attendanceRate={child.attendanceRate}
          subjectAverages={child.subjectAverages}
        />
      )}

      <Card>
        <h3 className="mb-3 font-semibold">{t("payments")}</h3>
        <ul className="space-y-2">
          {(child?.payments ?? []).map((p) => (
            <li
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
            >
              <span>
                {p.period} · {p.amount}€
              </span>
              <Badge
                tone={
                  p.status === "paye"
                    ? "green"
                    : p.status === "en_retard"
                    ? "red"
                    : "amber"
                }
              >
                {p.status === "paye"
                  ? t("paid")
                  : p.status === "en_retard"
                  ? t("late")
                  : t("pending")}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <MessageComposer meId={meId} recipients={teachers} />
    </div>
  );
}
