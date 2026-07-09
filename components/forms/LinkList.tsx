"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

type Link = {
  id: string;
  validated_by: string | null;
  parent: { full_name: string } | null;
  student: { full_name: string } | null;
};

export default function LinkList({ initial }: { initial: Link[] }) {
  const { t } = useI18n();
  const [links, setLinks] = useState<Link[]>(initial);

  async function act(id: string, action: "validate" | "unvalidate") {
    const res = await fetch("/api/admin/links", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      const updated = await res.json();
      setLinks((l) => l.map((x) => (x.id === id ? updated : x)));
    }
  }

  return (
    <ul className="space-y-2">
      {links.map((l) => (
        <li
          key={l.id}
          className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2"
        >
          <span className="text-sm">
            {l.parent?.full_name} → {l.student?.full_name}
          </span>
          <span className="flex items-center gap-2">
            <Badge tone={l.validated_by ? "green" : "amber"}>
              {l.validated_by ? "validé" : "attente"}
            </Badge>
            {l.validated_by ? (
              <Button
                variant="ghost"
                onClick={() => act(l.id, "unvalidate")}
              >
                ✗
              </Button>
            ) : (
              <Button onClick={() => act(l.id, "validate")}>
                {t("validate")}
              </Button>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
