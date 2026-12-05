"use client";

import { useEffect, useMemo, useState } from "react";
import { loadCrmLeads } from "@/lib/loadCrmLeads";
import type { Lead } from "@/components/admin/types";
import { MailMessageActions } from "@/components/admin/MailMessageActions";
import { Inbox, Mail, MailOpen, Search, Send, Paperclip } from "lucide-react";
import { useAdminPageCtx } from "@/components/admin/AdminPageContext";
import { Pagination } from "@/components/admin/Pagination";
import { getInboxThreads, type InboxFolder, type InboxChannel } from "@/lib/customerInbox";
import { formatApptDate, formatApptTime } from "@/lib/scheduling";

const PAGE_SIZE = 20;
const folders = [
  { id: "inbox", label: "Inbox", Icon: Inbox },
  { id: "unread", label: "Unread", Icon: Mail },
  { id: "sent", label: "Sent", Icon: Send },
  { id: "all", label: "All Mail", Icon: MailOpen },
] as const;

export function InboxView({ includeDeleted, onDeletedMailChanged }: { includeDeleted: boolean; onDeletedMailChanged: () => void }) {
  const { scopedLeads, openMessagesModal, globalSearch, setGlobalSearch, upsertLead } = useAdminPageCtx();
  const [folder, setFolder] = useState<InboxFolder>("inbox");
  const [channel, setChannel] = useState<InboxChannel>("email");
  const [page, setPage] = useState(1);
  const [mailbox, setMailbox] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    let disposed = false;
    void Promise.allSettled([
      loadCrmLeads(controller.signal, "inbox"),
      includeDeleted ? loadCrmLeads(controller.signal, "deleted-inbox") : Promise.resolve([] as Lead[]),
    ]).then(([active, deleted]) => {
      if (disposed) return;
      setMailbox(current => [
        ...(active.status === "fulfilled" ? active.value : current.filter(lead => !lead.deletedAt)),
        ...(deleted.status === "fulfilled" ? deleted.value : current.filter(lead => lead.deletedAt)),
      ]);
      if (active.status === "rejected") throw active.reason;
      if (deleted.status === "rejected") throw new Error("Could not load deleted-lead conversations. Please retry.");
      setError("");
    }).catch(error => {
      if (!disposed) setError(error instanceof Error && error.name !== "AbortError" ? error.message : "Loading the inbox took too long. Please retry.");
    }).finally(() => {
      clearTimeout(timeout);
      if (!disposed) setLoading(false);
    });
    return () => { disposed = true; clearTimeout(timeout); controller.abort(); };
  }, [scopedLeads, includeDeleted, retry]);
  const mailLeads = useMemo(() => {
    const byId = new Map(mailbox.filter(lead => !lead.deletedAt).map(lead => [lead.id, lead]));
    // Keep the same role/legacy scope as the dashboard and reflect read markers
    // immediately when a conversation was opened, before the next poll.
    const active = scopedLeads.map(lead => {
      const mail = byId.get(lead.id);
      return mail ? { ...lead, ...mail, messages: !lead.dashboardSummary && lead.messages ? lead.messages : mail.messages } : lead;
    });
    if (!includeDeleted) return active;
    return [...active, ...mailbox.filter(lead => lead.deletedAt && !byId.has(lead.id))];
  }, [scopedLeads, mailbox, includeDeleted]);
  const threads = useMemo(() => getInboxThreads(mailLeads, folder, channel, globalSearch), [mailLeads, folder, channel, globalSearch]);
  const counts = useMemo(() => Object.fromEntries(folders.map(item => [item.id, getInboxThreads(mailLeads, item.id, channel).length])), [mailLeads, channel]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(threads.length / PAGE_SIZE)));

  return <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
    <div className="border-b border-slate-200 p-4 sm:p-5"><h2 className="text-lg font-bold text-slate-900">Conversation Inbox</h2><p className="mt-1 text-xs text-slate-500">Inbox shows received messages, Sent shows outgoing messages, and All Mail shows both. Read emails stay in Inbox. Open a conversation to see its full history.</p></div>
    {error && <div role="alert" className="flex items-center justify-between gap-3 bg-amber-50 p-4 text-sm text-amber-800"><span>{error}</span><button type="button" onClick={() => { setLoading(true); setError(""); setRetry(value => value + 1); }} className="font-semibold underline">Retry</button></div>}
    {loading && <div role="status" className="px-4 py-3 text-sm text-slate-500">Loading conversations…</div>}
    <div className="flex flex-col md:flex-row">
      <nav aria-label="Mailbox folders" className="flex gap-1 border-b border-slate-200 bg-slate-50 p-3 md:w-44 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        {folders.map(({ id, label, Icon }) => <button key={id} type="button" aria-current={folder === id ? "page" : undefined} onClick={() => { setFolder(id); setPage(1); }} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${folder === id ? "bg-blue-100 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}><Icon className="h-4 w-4" /><span>{label}</span><span className="ml-auto text-[10px]">{counts[id]}</span></button>)}
      </nav>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4"><div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input aria-label="Search conversations" value={globalSearch} onChange={event => { setGlobalSearch(event.target.value); setPage(1); }} placeholder="Search sender, job #, subject or message..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none" /></div><select aria-label="Message channel" value={channel} onChange={event => { setChannel(event.target.value as InboxChannel); setPage(1); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"><option value="email">Email</option><option value="sms">SMS / Dispatch</option><option value="all">All Messages</option></select></div>
        <div className="divide-y divide-slate-100">
          {threads.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(({ lead, latest, unreadCount, messageCount }) => <div key={lead.id}><button type="button" onClick={() => { void openMessagesModal(lead, latest.channel === "sms" ? "sms" : "email"); }} className={`flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-blue-50/50 ${unreadCount ? "bg-blue-50/30" : "bg-white"}`}>
            <span className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${unreadCount ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"}`}>{unreadCount ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}</span>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><span className={`truncate text-sm text-slate-900 ${unreadCount ? "font-bold" : "font-medium"}`}>{lead.name || lead.email || lead.phone || "Customer"}<span className="ml-2 text-[10px] font-normal text-slate-400">{messageCount} messages</span></span><time dateTime={latest.time} className="shrink-0 text-[10px] text-slate-500">{formatApptDate(latest.time)} {formatApptTime(latest.time)}</time></div><div className="mt-1 flex items-center gap-2"><span className={`truncate text-xs text-slate-700 ${unreadCount ? "font-semibold" : ""}`}>{latest.subject || (latest.channel === "sms" ? "SMS conversation" : "Customer enquiry")}</span>{latest.attachments?.length ? <Paperclip className="h-3 w-3 shrink-0 text-slate-400" /> : null}{unreadCount > 0 && <span className="shrink-0 rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white">{unreadCount} unread</span>}</div><p className="mt-1 truncate text-xs text-slate-500">{latest.from === "groutix" ? "You: " : ""}{latest.text.replace(/\s+/g, " ")}</p><p className="mt-1 truncate text-[10px] text-slate-400">{[lead.jobNo, lead.email, lead.phone].filter(Boolean).join(" · ")}</p></div>
            {lead.deletedAt && <span className="shrink-0 rounded bg-rose-50 px-2 py-1 text-[10px] font-medium text-rose-700">Deleted lead</span>}
          </button>
            {(!latest.channel || latest.channel === "email") && <div className="px-4 pb-3 text-slate-600"><span className="mb-1 block text-[10px] text-slate-400">Latest email</span><MailMessageActions leadId={lead.id} deletedLead={Boolean(lead.deletedAt)} message={latest} onUpdated={patch => {
              const messages = lead.messages?.map(message => message.id === latest.id ? { ...message, ...patch } : message);
              const updated = { ...lead, messages, hasCustomerUnread: messages?.some(message => !message.deletedAt && message.from === "customer" && message.read === false) };
              setMailbox(items => items.map(item => item.id === lead.id ? updated : item));
              if (lead.deletedAt) onDeletedMailChanged();
              else upsertLead(updated);
            }} /></div>}
          </div>)}
          {!loading && !error && threads.length === 0 && <div className="px-4 py-16 text-center text-sm text-slate-400">{globalSearch.trim() ? "No conversations match your search." : folder === "unread" ? "No unread conversations. Your read mail is still in Inbox and All Mail." : "No conversations in this folder."}</div>}
        </div>
        <div className="px-4 pb-4"><Pagination page={currentPage} pageSize={PAGE_SIZE} total={threads.length} onPage={setPage} /></div>
      </div>
    </div>
  </div>;
}
