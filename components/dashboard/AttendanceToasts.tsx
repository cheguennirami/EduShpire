"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-client";

export default function AttendanceToasts({
  studentIds,
  names,
}: {
  studentIds: string[];
  names: Record<string, string>;
}) {
  const [toasts, setToasts] = useState<
    { id: string; text: string }[]
  >([]);

  useEffect(() => {
    if (!studentIds.length) return;
    const channel = supabaseBrowser
      .channel("attendance-alerts")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "attendance",
          filter: `student_id=in.(${studentIds.join(",")})`,
        },
        (payload: { new: { student_id: string; present: boolean } }) => {
          const name = names[payload.new.student_id] ?? "Étudiant";
          const text = payload.new.present
            ? `✅ ${name} : présent(e)`
            : `⚠️ ${name} : absent(e)`;
          const id = Math.random().toString();
          setToasts((t) => [...t, { id, text }]);
          setTimeout(
            () => setToasts((t) => t.filter((x) => x.id !== id)),
            5000
          );
        }
      )
      .subscribe();
    return () => {
      supabaseBrowser.removeChannel(channel);
    };
  }, [studentIds, names]);

  if (!toasts.length) return null;
  return (
    <div className="fixed right-4 top-4 z-50 space-y-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded-lg bg-brand-600 px-4 py-3 text-sm text-white shadow-lg"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
