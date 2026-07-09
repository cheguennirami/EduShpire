"use client";

import { useState } from "react";
import { Card, Select, Badge, StatCard, SectionTitle } from "@/components/ui";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/dashboard/PageHero";
import { useI18n } from "@/lib/i18n";
import StudentCharts from "@/components/dashboard/StudentCharts";
import MessageComposer from "@/components/forms/MessageComposer";
import AttendanceToasts from "@/components/dashboard/AttendanceToasts";
import { Wallet, Baby, MessageSquare, Users } from "lucide-react";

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

      <Reveal>
        <PageHero
          title="Espace Parent"
          subtitle="Suivez vos enfants en temps réel"
          icon={<Users className="h-7 w-7" />}
          accent="emerald"
        />
      </Reveal>

      <Reveal>
        <Card hover className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
            <Baby className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-ink-500">Enfant sélectionné</p>
            <Select
              className="mt-1 max-w-xs border-0 bg-transparent p-0 text-lg font-bold text-ink-900 focus:ring-0"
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
        </Card>
      </Reveal>

      <div id="overview" className="scroll-mt-24 grid gap-4 sm:grid-cols-2">
        <Reveal>
          <StatCard label="À payer" value={`${dueTotal} €`} icon={<Wallet className="h-6 w-6" />} accent="amber" />
        </Reveal>
        <Reveal delay={0.05}>
          <StatCard label={t("attendanceRate")} value={`${Math.round(child?.attendanceRate ?? 0)}%`} icon={<Users className="h-6 w-6" />} accent="green" />
        </Reveal>
      </div>

      <Reveal>
        <section id="progress" className="scroll-mt-24">
          <SectionTitle title="Tableau de bord" icon={<Baby className="h-5 w-5" />} />
          {child && (
            <StudentCharts
              progress={child.progress}
              attendanceRate={child.attendanceRate}
              subjectAverages={child.subjectAverages}
            />
          )}
        </section>
      </Reveal>

      <Reveal>
        <section id="payments" className="scroll-mt-24">
          <SectionTitle title="Paiements" icon={<Wallet className="h-5 w-5" />} />
          <Card>
            {(child?.payments ?? []).length === 0 ? (
              <p className="text-sm text-ink-500">Aucun paiement.</p>
            ) : (
              <ul className="space-y-2">
                {(child?.payments ?? []).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2.5 text-sm"
                  >
                    <span className="font-medium text-ink-800">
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
            )}
          </Card>
        </section>
      </Reveal>

      <Reveal>
        <section>
          <SectionTitle title="Messagerie" icon={<MessageSquare className="h-5 w-5" />} />
          <MessageComposer meId={meId} recipients={teachers} />
        </section>
      </Reveal>
    </div>
  );
}
