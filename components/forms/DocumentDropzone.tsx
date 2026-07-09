"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Card, Button, Select } from "@/components/ui";

export default function DocumentDropzone({
  courseId,
  role,
}: {
  courseId?: string;
  role: string;
}) {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [visibleTo, setVisibleTo] = useState<string>("professeur,etudiant");

  async function upload() {
    if (!file) return;
    setErr(null);
    setMsg(null);
    setUploading(true);
    try {
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileType: file.type || "application/octet-stream",
          course_id: courseId ?? null,
          visible_to: visibleTo.split(",").filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "err");
      const { uploadUrl } = await res.json();
      const put = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!put.ok) throw new Error("upload_failed");
      setMsg("uploaded");
      setFile(null);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("documents")}</h3>
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="mb-2 block w-full text-sm"
      />
      {role === "professeur" || role === "admin" ? (
        <Select
          className="mb-2"
          value={visibleTo}
          onChange={(e) => setVisibleTo(e.target.value)}
        >
          <option value="professeur,etudiant">professeur + etudiant</option>
          <option value="professeur">professeur</option>
          <option value="etudiant">etudiant</option>
          <option value="professeur,etudiant,parent">+ parent</option>
        </Select>
      ) : null}
      {err && <p className="mb-2 text-sm text-red-600">{err}</p>}
      {msg && <p className="mb-2 text-sm text-green-600">✓ {msg}</p>}
      <Button
        onClick={upload}
        disabled={!file || uploading}
        className="w-full"
      >
        {uploading ? "…" : t("submit")}
      </Button>
    </Card>
  );
}
