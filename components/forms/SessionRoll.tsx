"use client";

import { useState } from "react";
import { Select, Card } from "@/components/ui";
import AttendanceRoll from "./AttendanceRoll";

type Session = {
  id: string;
  start_time: string;
  subject: string;
  students: { id: string; full_name: string }[];
};

export default function SessionRoll({ sessions }: { sessions: Session[] }) {
  const [idx, setIdx] = useState(0);
  if (!sessions.length)
    return <p className="text-sm text-slate-500">Aucune séance planifiée.</p>;
  const s = sessions[idx];
  return (
    <Card>
      <Select
        className="mb-3"
        value={idx}
        onChange={(e) => setIdx(Number(e.target.value))}
      >
        {sessions.map((sess, i) => (
          <option key={sess.id} value={i}>
            {sess.subject} — {new Date(sess.start_time).toLocaleString()}
          </option>
        ))}
      </Select>
      <AttendanceRoll sessionId={s.id} students={s.students} />
    </Card>
  );
}
