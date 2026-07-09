"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadialBarChart,
  RadialBar,
  Cell,
  PieChart,
  Pie,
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

const COLORS = ["#1746f5", "#588dff", "#8eb6ff", "#a855f7", "#22d3ee"];

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-100 bg-white/95 px-3 py-2 text-xs shadow-card backdrop-blur">
      <p className="font-semibold text-ink-900">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-ink-500">
          {p.name}: <span className="font-semibold text-ink-800">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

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
  const homeworkPct = homework.length
    ? Math.round((completed / homework.length) * 100)
    : 0;

  const radial = [{ name: t("attendanceRate"), value: Math.round(attendanceRate), fill: "#1746f5" }];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="relative overflow-hidden">
        <h3 className="mb-2 font-semibold text-ink-900">{t("attendanceRate")}</h3>
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="50%" height={170}>
            <RadialBarChart
              innerRadius="70%"
              outerRadius="100%"
              data={radial}
              startAngle={90}
              endAngle={90 - (Math.round(attendanceRate) / 100) * 360}
            >
              <RadialBar background dataKey="value" cornerRadius={20} />
            </RadialBarChart>
          </ResponsiveContainer>
          <div className="text-4xl font-extrabold text-brand-600">
            {Math.round(attendanceRate)}%
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold text-ink-900">
          {t("averageScore")} / {t("subject")}
        </h3>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={subjectAverages}>
            <defs>
              <linearGradient id="bar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#588dff" />
                <stop offset="100%" stopColor="#1746f5" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eceef2" vertical={false} />
            <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "#63718c" }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#63718c" }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f6f7f9" }} />
            <Bar dataKey="average" fill="url(#bar)" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card>
        <h3 className="mb-2 font-semibold text-ink-900">{t("progress")} (trend)</h3>
        <ResponsiveContainer width="100%" height={190}>
          <AreaChart data={trend}>
            <defs>
              <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1746f5" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#1746f5" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#eceef2" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#63718c" }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#63718c" }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="pct" stroke="#1746f5" strokeWidth={2.5} fill="url(#area)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card className="relative overflow-hidden">
        <h3 className="mb-2 font-semibold text-ink-900">{t("homework")}</h3>
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="45%" height={150}>
            <PieChart>
              <Pie
                data={[
                  { name: "done", value: homeworkPct },
                  { name: "rest", value: 100 - homeworkPct },
                ]}
                dataKey="value"
                innerRadius={40}
                outerRadius={60}
                startAngle={90}
                endAngle={-270}
                paddingAngle={2}
              >
                <Cell fill="#22c55e" />
                <Cell fill="#eceef2" />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div>
            <p className="text-4xl font-extrabold text-emerald-600">{homeworkPct}%</p>
            <p className="mt-1 text-sm text-ink-500">
              {completed}/{homework.length} {t("homework")}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
