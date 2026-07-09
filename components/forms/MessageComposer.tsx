"use client";

import { useEffect, useState, useRef } from "react";
import { supabaseBrowser } from "@/lib/supabase-client";
import { useI18n } from "@/lib/i18n";
import { Card, Input, Select, Button } from "@/components/ui";

type Msg = {
  id: string;
  content: string;
  created_at: string;
  sender_id: string;
  sender_name?: string;
};

export default function MessageComposer({
  meId,
  recipients,
}: {
  meId: string;
  recipients: { id: string; full_name: string }[];
}) {
  const { t } = useI18n();
  const [recipient_id, setRecipient] = useState(recipients[0]?.id ?? "");
  const [content, setContent] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function load() {
    const res = await fetch("/api/messages");
    if (res.ok) setMessages(await res.json());
  }

  useEffect(() => {
    load();
    const channel = supabaseBrowser
      .channel("messages-" + meId)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `sender_id=eq.${meId}`,
        },
        (payload) => setMessages((m) => [...m, payload.new as Msg])
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${meId}`,
        },
        (payload) => setMessages((m) => [...m, payload.new as Msg])
      )
      .subscribe();
    return () => {
      supabaseBrowser.removeChannel(channel);
    };
  }, [meId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() || !recipient_id) return;
    setLoading(true);
    await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient_id, content }),
    });
    setContent("");
    setLoading(false);
    load();
  }

  if (!recipients.length)
    return <p className="text-sm text-slate-500">No conversations available.</p>;

  return (
    <Card>
      <h3 className="mb-3 font-semibold">{t("messages")}</h3>
      <div
        ref={listRef}
        className="mb-3 h-48 space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3"
      >
        {messages.length === 0 && (
          <p className="text-sm text-slate-400">{t("noData")}</p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.sender_id === meId ? "text-right" : "text-left"
            }
          >
            <span className="inline-block max-w-[80%] rounded-lg bg-brand-100 px-3 py-1.5 text-sm">
              {m.content}
            </span>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="space-y-2">
        <Select
          value={recipient_id}
          onChange={(e) => setRecipient(e.target.value)}
        >
          {recipients.map((r) => (
            <option key={r.id} value={r.id}>
              {r.full_name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Input
            placeholder="…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Button type="submit" disabled={loading}>
            {t("send")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
