"use client";

import { useEffect, useState } from "react";
import { Card, Button } from "@/components/ui";

export default function DocumentList({ courseId }: { courseId?: string }) {
  const [docs, setDocs] = useState<{ id: string; file_type: string; url: string | null }[]>([]);

  useEffect(() => {
    const qs = courseId ? `?course_id=${courseId}` : "";
    fetch("/api/documents" + qs)
      .then((r) => r.json())
      .then(setDocs)
      .catch(() => setDocs([]));
  }, [courseId]);

  if (!docs.length)
    return (
      <Card>
        <p className="text-sm text-slate-500">Aucun document.</p>
      </Card>
    );

  return (
    <Card>
      <h3 className="mb-3 font-semibold">Documents</h3>
      <ul className="space-y-2">
        {docs.map((d) => (
          <li
            key={d.id}
            className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
          >
            <span>{d.file_type}</span>
            {d.url ? (
              <a href={d.url} target="_blank" rel="noreferrer">
                <Button variant="secondary">Ouvrir</Button>
              </a>
            ) : (
              <span className="text-slate-400">—</span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
