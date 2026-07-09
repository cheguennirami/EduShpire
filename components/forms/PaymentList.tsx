"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

type Payment = {
  id: string;
  student_name?: string;
  amount: number;
  period: string;
  status: "paye" | "en_attente" | "en_retard";
};

const tone = { paye: "green", en_attente: "amber", en_retard: "red" } as const;

export default function PaymentList({ initial }: { initial: Payment[] }) {
  const { t } = useI18n();
  const [items, setItems] = useState<Payment[]>(initial);

  async function markPaid(id: string) {
    const res = await fetch("/api/payments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "paye" }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((i) => i.map((x) => (x.id === id ? updated : x)));
    }
  }

  return (
    <ul className="space-y-2">
      {items.map((p) => (
        <li
          key={p.id}
          className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
        >
          <span className="text-sm">
            {p.student_name} · {p.period} · {p.amount}€
          </span>
          <span className="flex items-center gap-2">
            <Badge tone={tone[p.status]}>
              {p.status === "paye"
                ? t("paid")
                : p.status === "en_retard"
                ? t("late")
                : t("pending")}
            </Badge>
            {p.status !== "paye" && (
              <Button onClick={() => markPaid(p.id)}>reçu</Button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
