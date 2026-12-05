"use client";

import { useState } from "react";
import type { CustomerMessage } from "@/components/admin/types";

export function MailMessageActions({ leadId, deletedLead, message, bodyId, onUpdated }: {
  leadId: string;
  deletedLead?: boolean;
  message: CustomerMessage;
  bodyId?: string;
  onUpdated: (patch: Partial<CustomerMessage>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyResult, setCopyResult] = useState<{ id: string; status: "copied" | "manual"; text: string; bodyOnly: boolean }>();
  if (message.initial || message.deletedAt || (message.channel && message.channel !== "email")) return null;

  const copyText = [
    message.subject?.trim() ? `Subject: ${message.subject}` : "",
    message.text,
  ].filter(Boolean).join("\n\n");
  const result = copyResult?.id === message.id ? copyResult : undefined;

  async function copyEmail(bodyOnly: boolean) {
    const text = bodyOnly && bodyId
      ? document.getElementById(bodyId)?.innerText?.trim() || message.text
      : copyText;
    try {
      await navigator.clipboard.writeText(text);
      setCopyResult({ id: message.id, status: "copied", text, bodyOnly });
    } catch {
      setCopyResult({ id: message.id, status: "manual", text, bodyOnly });
    }
  }

  async function update(action: "unread" | "delete") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/lead/${leadId}/messages`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [action === "delete" ? "deleteIds" : "unreadIds"]: [message.id], ...(deletedLead ? { deletedLead } : {}) }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Could not update this email.");
      }
      onUpdated(action === "delete" ? { deletedAt: new Date().toISOString(), read: true } : { read: false });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update this email.");
    } finally { setBusy(false); }
  }

  return <div className="flex flex-wrap items-center gap-2 text-[11px]" onClick={event => event.stopPropagation()}>
    {message.from === "groutix" && copyText.trim() && (
      <button type="button" onClick={() => copyEmail(false)} className="rounded border border-current/20 px-2 py-1 font-semibold hover:opacity-75">Copy email</button>
    )}
    {message.from === "groutix" && bodyId && message.text?.trim() && (
      <button type="button" onClick={() => copyEmail(true)} className="rounded border border-current/20 px-2 py-1 font-semibold hover:opacity-75">Copy text</button>
    )}
    {result?.status === "copied" && <span role="status">{result.bodyOnly ? "Text copied" : "Email copied"}</span>}
    {result?.status === "manual" && (
      <label className="basis-full">
        Copy the selected email text manually.
        <textarea readOnly autoFocus rows={4} value={result.text} onFocus={event => event.currentTarget.select()}
          className="mt-1 block w-full rounded border border-current/20 bg-white p-2 text-slate-900" />
      </label>
    )}
    {message.from === "customer" && <button type="button" disabled={busy || message.read === false} onClick={() => void update("unread")} className="rounded border border-current/20 px-2 py-1 font-semibold hover:opacity-75 disabled:opacity-40">{message.read === false ? "Unread" : "Mark as unread"}</button>}
    <button type="button" disabled={busy} onClick={() => void update("delete")} className="rounded border border-current/20 px-2 py-1 font-semibold hover:opacity-75 disabled:opacity-40">Delete email</button>
    {busy && <span role="status">Saving…</span>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
