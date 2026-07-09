"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

type ProgressRow = {
  id: string;
  course_id: string;
  entry_type: string;
  score: number | null;
  max_score: number | null;
  comment: string | null;
  created_at: string;
};

const COLORS = ["#1b4ef5", "#316dff", "#5896ff", "#8ebcff", "#bcd6ff"];

export default function StudentCharts({
  progress,
  attendanceRate,
  subjectAverages,
}: {
  progress: ProgressRow[];
  attendanceRate: number;
  subjectAverages: { subject: string; average: number }[];
}) {
  const { t } = useI18n();

  // Trend: chronological scores (notes only)
  const trend = progress
    .filter((p) => p.entry_type === "note" && p.score != null && p.max_score)
    .map((p) => ({
      date: new Date(p.created_at).toLocaleDateString(),
      pct: Math.round(((p.score as number) / (p.max_score as number)) * 100),
    }));

  const homework = progress.filter((p) => p.entry_type === "devoir");
  const completed = homework.filter(
    (h) => h.score != null && h.max_score && h.score >= h.max_score * 0.5
  ).length;

  const pie = [
    { name: t("attendanceRate"), value: Math.round(attendanceRate) },
    { name: "—", value: Math.round(100 - attendanceRate) },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <h3 className="mb-2 font-semibold">{t("attendanceRate")}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={pie}
              dataKey="value"
              nameKey="name"
              innerRadius={50}
              outerRadius={80}
            >
              {pie.map((_, i) => (
                <Cell key={i} fill={COLORS[i]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <p className="mt-1 text-center text-2xl font-bold text-brand-700">
          {Math.round(attendanceRate)}%
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold">{t("averageScore")} / {t("subject")}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={subjectAverages}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Bar dataKey="average" fill="#1b4ef5" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold">{t("progress")} (trend)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="pct" stroke="#1b4ef5" />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold">{t("homework")}</h3>
        <p className="text-5xl font-bold text-brand-700">
          {homework.length ? Math.round((completed / homework.length) * 100) : 0}%
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {completed}/{homework.length} {t("homework")}
        </p>
      </Card>
    </div>
  );
}
