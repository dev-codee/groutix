"use client";

import { useEffect, useRef, useState } from "react";
import { loadLeadScope } from "@/lib/loadCrmLeads";
import { ChevronDown, ChevronUp, Pencil, Save, X, StickyNote, Plus, Loader2 } from "lucide-react";
import type { Lead } from "@/components/admin/types";

interface Props {
  lead: Lead;
  onSave?: (id: string, scope: string) => Promise<unknown> | unknown;
  onSaveNotes?: (id: string, notes: string) => Promise<unknown> | unknown;
  readOnly?: boolean;
  notesField?: "technicianNotes" | "inspectionNotes";
  defaultOpen?: boolean;
  preferCustomerQuote?: boolean;
  scopeOnly?: boolean;
}

interface ScopeSection {
  title?: string;
  bullets: string[];
}

function parseBullets(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/(?:\r?\n)+|(?:\s*[•·◦▪]\s*)/)
    .map((s) => s.replace(/^[•·◦▪\-\*—]\s*/, "").trim())
    .filter((s) => s.length > 0 && s !== "—" && s !== "-");
}

function parseScopeText(text: string): ScopeSection[] {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sections: ScopeSection[] = [];
  let current: ScopeSection = { bullets: [] };

  for (const line of lines) {
    if (line.includes("•") || line.includes("·")) {
      const firstPart = line.split(/[•·◦▪]/)[0].trim().replace(/[—\-]+$/, "").trim();
      const bulletIndex = Math.min(
        line.indexOf("•") === -1 ? Infinity : line.indexOf("•"),
        line.indexOf("·") === -1 ? Infinity : line.indexOf("·")
      );
      const bulletParts = bulletIndex !== Infinity
        ? line.substring(bulletIndex).split(/(?:\s*[•·◦▪]\s*)/).map((p) => p.trim()).filter(Boolean)
        : [];

      if (firstPart && !line.startsWith("•") && !line.startsWith("·") && !line.startsWith("-") && !line.startsWith("*")) {
        if (current.title || current.bullets.length > 0) {
          sections.push(current);
        }
        current = {
          title: firstPart,
          bullets: bulletParts.map((b) => b.replace(/^[—\-]\s*/, "").trim()).filter(Boolean),
        };
      } else {
        current.bullets.push(...bulletParts.map((b) => b.replace(/^[—\-]\s*/, "").trim()).filter(Boolean));
      }
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      current.bullets.push(line.replace(/^[-*]\s*/, "").trim());
    } else {
      if (current.title || current.bullets.length > 0) {
        sections.push(current);
      }
      current = { title: line, bullets: [] };
    }
  }

  if (current.title || current.bullets.length > 0) {
    sections.push(current);
  }

  return sections;
}

function getInitialDraft(l: Lead): string {
  if (l.quoteScope && l.quoteScope.trim()) {
    return l.quoteScope.trim();
  }
  if (Array.isArray(l.quoteItems) && l.quoteItems.length > 0) {
    return l.quoteItems
      .map((it) => {
        const title = it.service || it.description || "";
        const rawScope = it.scope && it.scope !== title ? it.scope : "";
        const bullets = parseBullets(rawScope);
        if (bullets.length > 0) {
          return `${title}\n${bullets.map((b) => `• ${b}`).join("\n")}`;
        }
        return title;
      })
      .filter(Boolean)
      .join("\n\n");
  }
  return l.service || l.notes || l.message || "";
}

export function ScopeOfWorkPanel({ lead, onSave, onSaveNotes, readOnly = true, notesField = "technicianNotes", defaultOpen = false, preferCustomerQuote = false, scopeOnly = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const source = `${lead.id}:${lead.quoteUpdated || ""}:${lead.quoteReference || ""}:${lead.hasCustomerQuotes || false}`;
  const needsDetails = Boolean(lead.dashboardSummary || preferCustomerQuote);
  const [scopeRecord, setScopeRecord] = useState<{ source: string; values: Partial<Lead> } | null>(null);
  const [scopeError, setScopeError] = useState<{ source: string; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const pendingScope = useRef<{ source: string; promise: ReturnType<typeof loadLeadScope> } | null>(null);
  const loaded = scopeRecord?.source === source;
  const detailError = scopeError?.source === source ? scopeError.message : "";
  const loadingScope = needsDetails && !loaded && !detailError;
  const l = loaded && needsDetails ? { ...lead, ...scopeRecord.values } : lead;
  useEffect(() => {
    if (!open || !needsDetails || loaded) return;
    let disposed = false;
    const promise = pendingScope.current?.source === source ? pendingScope.current.promise : loadLeadScope(lead, preferCustomerQuote);
    pendingScope.current = { source, promise };
    void promise.then(values => {
      if (pendingScope.current?.promise === promise) pendingScope.current = null;
      if (!disposed) { setScopeRecord({ source, values }); setScopeError(null); }
    }).catch(error => {
      if (pendingScope.current?.promise === promise) pendingScope.current = null;
      if (!disposed) setScopeError({ source, message: error instanceof Error ? error.message : "Could not load the scope. Please retry." });
    });
    return () => { disposed = true; };
  }, [open, needsDetails, loaded, lead, preferCustomerQuote, source, retry]);

  const [editingScope, setEditingScope] = useState(false);
  const [scopeDraft, setScopeDraft] = useState("");
  const [savingScope, setSavingScope] = useState(false);
  const [savedScopeOverride, setSavedScopeOverride] = useState<string | null>(null);

  // Extra notes (technician external notes)
  const initialExtraNotes = l[notesField] ?? (notesField === "technicianNotes" ? l.scopeNotes : "") ?? "";
  const [savedNotes, setSavedNotes] = useState<{ source: string; value: string } | null>(null);
  const extraNotes = savedNotes?.source === initialExtraNotes ? savedNotes.value : initialExtraNotes;
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState("");

  const hasItems = Array.isArray(l.quoteItems) && l.quoteItems.length > 0;
  const activeScopeText = savedScopeOverride ?? l.quoteScope;
  const fallback = activeScopeText || (hasItems || scopeOnly ? null : (l.service || l.notes || l.message || null));

  if (!hasItems && !fallback && !extraNotes && !onSaveNotes) return null;

  function handleStartEditScope() {
    if (readOnly) return;
    setScopeDraft(savedScopeOverride ?? getInitialDraft(l));
    setEditingScope(true);
  }

  async function handleSaveScope() {
    if (readOnly || !onSave) return;
    setSavingScope(true);
    try {
      await onSave(l.id, scopeDraft);
      setSavedScopeOverride(scopeDraft);
      setEditingScope(false);
    } catch (err) {
      console.error("Failed to save scope:", err);
    } finally {
      setSavingScope(false);
    }
  }

  function handleStartEditNotes() {
    setNotesError("");
    setNotesDraft(extraNotes);
    setEditingNotes(true);
  }

  async function handleSaveNotes() {
    setSavingNotes(true);
    setNotesError("");
    const trimmed = notesDraft.trim();
    try {
      if (!onSaveNotes) throw new Error("Notes cannot be saved here.");
      const saved = await onSaveNotes(l.id, trimmed);
      if (saved === false) throw new Error("Could not save the note. Please try again.");
      setSavedNotes({ source: initialExtraNotes, value: trimmed });
      setEditingNotes(false);
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : "Could not save the note. Please try again.");
    } finally {
      setSavingNotes(false);
    }
  }

  // Sections to display
  let sections: ScopeSection[] = [];
  if (activeScopeText && activeScopeText.trim()) {
    sections = parseScopeText(activeScopeText);
  }
  if (hasItems && l.quoteItems) {
    sections.push(...l.quoteItems.map((it) => ({
      title: [it.code, it.service || it.description].filter(Boolean).join(" — ") || undefined,
      bullets: [
        ...(it.description && it.service && it.description !== it.service ? [it.description] : []),
        ...parseBullets(it.scope && it.scope !== it.service ? it.scope : ""),
        `Quantity: ${it.qty ?? 1}`,
      ],
    })));
  } else if (!sections.length && fallback) {
    sections = parseScopeText(fallback);
  }
  if (!scopeOnly && l.quoteTerms?.trim()) {
    sections.push({ title: "Quote Notes / Terms", bullets: [l.quoteTerms] });
  }

  return (
    <div className="border border-blue-200/60 rounded-xl bg-blue-50/20 overflow-hidden">
      {/* Clickable Header / Toggle Button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setEditingScope(false);
          setEditingNotes(false);
        }}
        className="w-full flex items-center justify-between px-2.5 py-2 hover:bg-blue-50/50 transition-colors cursor-pointer text-left select-none"
        title={open ? "Click to collapse Scope of Work" : "Click to view Scope of Work"}
      >
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-[10.5px] font-bold text-blue-800 uppercase tracking-wider flex items-center gap-1.5">
            Scope of Work
          </span>
          {readOnly && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Read-Only
            </span>
          )}
          {extraNotes && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/80 shadow-2xs">
              <StickyNote className="w-2.5 h-2.5 text-amber-700" />
              Extra Note
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-blue-700 shrink-0">
          <span className="text-[9.5px] font-medium text-slate-500">
            {open ? "Hide" : "View"}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          )}
        </div>
      </button>

      {/* Expanded Content */}
      {open && (
        <div className="px-2.5 pb-2.5 pt-2 border-t border-blue-200/40 bg-white/80 space-y-3">
          {loadingScope && <p role="status" className="text-xs text-slate-500">Loading scope of work…</p>}
          {detailError && <div role="alert" className="text-xs text-rose-700">{detailError} <button type="button" className="underline" onClick={() => { setScopeError(null); setRetry(value => value + 1); }}>Retry</button></div>}
          <div hidden={loadingScope || Boolean(detailError)} className="space-y-3">
          {/* SECTION 1: ACTUAL SCOPE OF WORK (READ ONLY) */}
          {editingScope && !readOnly ? (
            <div className="space-y-2">
              <textarea
                value={scopeDraft}
                onChange={(e) => setScopeDraft(e.target.value)}
                rows={8}
                autoFocus
                className="w-full text-[11px] text-slate-800 leading-relaxed border border-blue-200 rounded-lg p-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-y bg-white shadow-inner font-sans"
                placeholder="Enter scope of work with bullet points..."
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveScope}
                  disabled={savingScope}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-semibold rounded-lg transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                >
                  <Save className="w-3 h-3" />
                  {savingScope ? "Saving…" : "Save Scope"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingScope(false)}
                  className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              {sections.length > 0 ? (
                <div className="space-y-2.5">
                  {sections.map((sec, si) => (
                    <div key={si} className="space-y-1">
                      {sec.title && (
                        <div className="text-[11px] font-bold text-slate-900 leading-snug uppercase tracking-tight">
                          {sec.title}
                        </div>
                      )}
                      {sec.bullets.length > 0 && (
                        <ul className="space-y-1 pl-1">
                          {sec.bullets.map((bullet, bi) => (
                            <li
                              key={bi}
                              className="flex items-start gap-1.5 text-[11px] text-slate-700 leading-snug"
                            >
                              <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                              <span className="break-words whitespace-pre-wrap">{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 italic">
                  No scope details specified.
                </div>
              )}

              {/* Edit scope button (Hidden when readOnly) */}
              {!readOnly && (
                <div className="pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleStartEditScope}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[10.5px] font-semibold text-blue-700 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit Scope of Work</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {notesError && <p role="alert" className="text-xs text-rose-700">{notesError}</p>}
          {/* SECTION 2: EXTRA / EXTERNAL NOTES */}
          <div className="pt-2 border-t border-slate-200/70">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                Extra Notes / Site Remarks
              </span>
              {!editingNotes && extraNotes && (
                <button
                  type="button"
                  onClick={handleStartEditNotes}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  Edit Note
                </button>
              )}
            </div>

            {editingNotes ? (
              <div className="space-y-2">
                <textarea
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  rows={3}
                  autoFocus
                  className="w-full text-xs text-slate-800 leading-relaxed border border-amber-300 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white shadow-inner"
                  placeholder="Add any extra external notes, on-site observations, or variations here (will not change the actual scope of work text)..."
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-semibold rounded-lg transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                  >
                    {savingNotes ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                    <span>{savingNotes ? "Saving…" : "Save Extra Note"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingNotes(false)}
                    className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : extraNotes ? (
              <div className="p-2.5 rounded-lg bg-amber-50/80 border border-amber-200/90 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed shadow-2xs font-sans">
                {extraNotes}
              </div>
            ) : (
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-dashed border-slate-200">
                <span className="text-[11px] text-slate-500 italic">
                  No extra notes added.
                </span>
                <button
                  type="button"
                  onClick={handleStartEditNotes}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold transition-colors cursor-pointer shadow-2xs"
                >
                  <Plus className="w-3 h-3" />
                  Add Extra Note
                </button>
              </div>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
