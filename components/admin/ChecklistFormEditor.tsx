"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { DEFAULT_CHECKLIST_FORM, SMART_QUESTION_LABELS, type ChecklistForm, type SmartQuestion } from "@/lib/checklistForm";
import { DEFAULT_JOB_CHECKLIST_SETTINGS, JOB_CHECKLIST_COPY, JOB_CHOICE_LABELS, JOB_QUESTION_TYPES, OPTIONAL_JOB_SECTIONS, type JobChecklistCopy, type JobChecklistSettings } from "@/lib/jobChecklistSettings";

const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none";

function JobChecklistFields({ settings, onChange }: { settings: JobChecklistSettings; onChange: (job: JobChecklistSettings) => void }) {
  return (
    <>
      <details open className="space-y-3 border-t border-slate-200 pt-4">
        <summary className="cursor-pointer text-sm font-bold">Headings, questions and placeholders</summary>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(JOB_CHECKLIST_COPY) as (keyof JobChecklistCopy)[]).map(key => (
            <label key={key} className="space-y-1 text-xs font-semibold text-slate-700">
              <span>{key.replace(/([A-Z])/g, " $1").replace(/^./, letter => letter.toUpperCase())}</span>
              <input className={inputClass} value={settings.copy[key]} maxLength={400}
                onChange={event => onChange({ ...settings, copy: { ...settings.copy, [key]: event.target.value } })} />
            </label>
          ))}
        </div>
      </details>
      <details className="space-y-3 border-t border-slate-200 pt-4">
        <summary className="cursor-pointer text-sm font-bold">Answer labels</summary>
        <p className="text-xs text-slate-600">Labels can change while the saved answer values and quote item matching stay consistent.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(JOB_CHOICE_LABELS).map(([key, label]) => (
            <label key={key} className="space-y-1 text-xs font-semibold text-slate-700">
              <span>{label}</span>
              <input className={inputClass} value={settings.optionLabels[key]} maxLength={120}
                onChange={event => onChange({ ...settings, optionLabels: { ...settings.optionLabels, [key]: event.target.value } })} />
            </label>
          ))}
        </div>
      </details>
      <details className="space-y-3 border-t border-slate-200 pt-4">
        <summary className="cursor-pointer text-sm font-bold">Optional sections</summary>
        <div className="grid gap-2 sm:grid-cols-2">
          {OPTIONAL_JOB_SECTIONS.map(section => (
            <label key={section} className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={!settings.hiddenSections.includes(section)} onChange={event => onChange({
                ...settings, hiddenSections: event.target.checked ? settings.hiddenSections.filter(item => item !== section) : [...settings.hiddenSections, section],
              })} />
              Show {settings.copy[section]}
            </label>
          ))}
        </div>
      </details>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["additionalAreas", "photoCategories"] as const).map(key => (
          <label key={key} className="space-y-1 text-xs font-semibold text-slate-700">
            <span>{key === "additionalAreas" ? "Additional area choices" : "Photo categories"} (one per line)</span>
            <textarea rows={5} className={inputClass} value={settings[key].join("\n")}
              onChange={event => onChange({ ...settings, [key]: event.target.value.split("\n") })} />
          </label>
        ))}
      </div>
      <section className="space-y-3 border-t border-slate-200 pt-4">
        <div className="flex justify-between gap-3">
          <h3 className="text-sm font-bold">Custom questions</h3>
          <button type="button" className="inline-flex items-center gap-1 text-xs font-bold text-blue-700" onClick={() => onChange({
            ...settings, questions: [...settings.questions, { id: crypto.randomUUID(), label: "", type: "text", options: [], required: false }],
          })}><Plus className="h-4 w-4" />Add question</button>
        </div>
        {settings.questions.map((question, index) => {
          const update = (patch: Partial<typeof question>) => onChange({
            ...settings, questions: settings.questions.map(item => item.id === question.id ? { ...item, ...patch } : item),
          });
          return (
            <div key={question.id} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-2">
                <input aria-label={`Question ${index + 1} label`} className={inputClass} placeholder="Question shown to customers"
                  value={question.label} onChange={event => update({ label: event.target.value })} />
                <button type="button" aria-label={`Remove question ${index + 1}`} className="text-rose-600" onClick={() => onChange({
                  ...settings, questions: settings.questions.filter(item => item.id !== question.id),
                })}><Trash2 className="h-4 w-4" /></button>
              </div>
              <label className="block text-xs font-semibold">Answer type
                <select className={inputClass} value={question.type} onChange={event => update({ type: event.target.value as typeof question.type })}>
                  {JOB_QUESTION_TYPES.map((type, index) => <option key={type} value={type}>{["Short text", "Long text", "Number", "One choice", "Multiple choices"][index]}</option>)}
                </select>
              </label>
              {(question.type === "single" || question.type === "multiple") && <label className="block text-xs font-semibold">Choices (one per line)
                <textarea className={inputClass} rows={3} value={question.options.join("\n")} onChange={event => update({ options: event.target.value.split("\n") })} />
              </label>}
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={question.required} onChange={event => update({ required: event.target.checked })} />Required
              </label>
            </div>
          );
        })}
      </section>
    </>
  );
}

export function ChecklistFormEditor() {
  const [form, setForm] = useState<ChecklistForm>(DEFAULT_CHECKLIST_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"job" | "legacy">("job");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings/checklist-form", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load quote request settings.");
        setForm(data.form);
        setLoaded(true);
      })
      .catch(error => setMessage(error.message || "Could not load quote request settings."))
      .finally(() => setLoading(false));
  }, []);

  function change(next: ChecklistForm) {
    setForm(next);
    setDirty(true);
    setMessage("");
  }

  async function save() {
    if (saving || !loaded) return;
    if ([...form.customQuestions, ...form.job.questions].some(q => !q.label.trim() || (["single", "multiple"].includes(q.type) && !q.options.some(option => option.trim())))) {
      setMessage("Give every added question a label and at least one choice for selection questions.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings/checklist-form", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save quote request settings.");
      setForm(data.form);
      setDirty(false);
      setMessage("Quote request form saved for all customers.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save quote request settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" />Loading quote request settings…</div>;
  if (!loaded) return <p role="alert" className="text-sm text-red-700">{message}</p>;

  return <div className="max-w-4xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
    <div>
      <h2 className="text-base font-bold text-slate-900">Checklist editor</h2>
      <p className="mt-1 text-xs text-slate-500">The website form and emailed Step 2 links use the same published checklist.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      {(["job", "legacy"] as const).map(key => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}
        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${view === key ? "border-blue-500 bg-blue-50 text-blue-800" : "border-slate-200 text-slate-600"}`}>
        {key === "job" ? "Website & emailed checklist" : "Legacy Smart Quote Request"}
      </button>)}
    </div>
    <fieldset disabled={saving} className="space-y-5">
    {view === "job" ? <JobChecklistFields settings={form.job} onChange={job => change({ ...form, job })} /> : <>
    <section className="space-y-3 border-t border-slate-200 pt-5">
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-800">Service choices</h3><button type="button" className="text-xs font-bold text-blue-700 inline-flex items-center gap-1" onClick={() => change({ ...form, serviceChoices: [...form.serviceChoices, "New service"] })}><Plus className="w-4 h-4"/>Add service</button></div>
      <p className="text-xs text-slate-500">Shower and balcony use their guided questions. Additional services use the general tiled area questions and are marked for manual pricing.</p>
      <div className="grid gap-2 sm:grid-cols-2">{form.serviceChoices.map((service, index) => <div key={index} className="flex gap-2"><input aria-label={`Service ${index + 1}`} className={inputClass} value={form.serviceLabels[service] || service} onChange={event => {
        const next = event.target.value;
        if (["Shower", "Bathroom", "Balcony", "Other tiled area"].includes(service)) change({ ...form, serviceLabels: { ...form.serviceLabels, [service]: next } });
        else change({ ...form, serviceChoices: form.serviceChoices.map((item, i) => i === index ? next : item), customQuestions: form.customQuestions.map(q => q.service === service ? { ...q, service: next } : q) });
      }}/><button type="button" disabled={form.serviceChoices.length <= 1} aria-label={`Remove ${service}`} className="text-rose-600 disabled:opacity-40" onClick={() => change({ ...form, serviceChoices: form.serviceChoices.filter((_, i) => i !== index), customQuestions: form.customQuestions.filter(q => q.service !== service) })}><Trash2 className="w-4 h-4"/></button></div>)}</div>
    </section>
    <div className="grid gap-3 sm:grid-cols-2">
      {(["title", "pageTitle"] as const).map(key => <label key={key} className="space-y-1 text-xs font-semibold text-slate-700">
        <span>{key === "title" ? "Form title" : "Area heading"}</span>
        <input className={inputClass} value={form[key]} onChange={event => change({ ...form, [key]: event.target.value })} />
      </label>)}
      <label className="space-y-1 text-xs font-semibold text-slate-700 sm:col-span-2">
        <span>Introduction</span>
        <textarea rows={3} className={inputClass} value={form.intro} onChange={event => change({ ...form, intro: event.target.value })} />
      </label>
    </div>
    <section className="space-y-3 border-t border-slate-200 pt-5">
      <h3 className="text-sm font-bold text-slate-800">Built-in questions</h3>
      <p className="text-xs text-slate-500">Edit a label or hide a question. To change its answer choices, hide it and add a replacement question below. The service selector always remains visible so answers reach the right CRM area.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {SMART_QUESTION_LABELS.filter(key => key !== "What area requires attention?").map(key => <div key={key} className="rounded-xl border border-slate-200 p-3 space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={!form.hiddenQuestions.includes(key)} onChange={event => change({ ...form, hiddenQuestions: event.target.checked ? form.hiddenQuestions.filter(item => item !== key) : [...form.hiddenQuestions, key] })}/>Show {key}</label>
          <input aria-label={`Label for ${key}`} className={inputClass} value={form.questionLabels[key] || key} disabled={form.hiddenQuestions.includes(key)} onChange={event => change({ ...form, questionLabels: { ...form.questionLabels, [key]: event.target.value } })}/>
        </div>)}
      </div>
    </section>
    <section className="space-y-3 border-t border-slate-200 pt-5">
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-800">Photo categories</h3><button type="button" className="text-xs font-bold text-blue-700 inline-flex items-center gap-1" onClick={() => change({ ...form, photoCategories: [...form.photoCategories, "New photo category"] })}><Plus className="w-4 h-4"/>Add category</button></div>
      <div className="grid gap-2 sm:grid-cols-2">{form.photoCategories.map((category, index) => <div key={index} className="flex gap-2"><input aria-label={`Photo category ${index + 1}`} className={inputClass} value={category} onChange={event => change({ ...form, photoCategories: form.photoCategories.map((item, i) => i === index ? event.target.value : item) })}/><button type="button" aria-label={`Remove ${category}`} className="text-rose-600" onClick={() => change({ ...form, photoCategories: form.photoCategories.filter((_, i) => i !== index) })}><Trash2 className="w-4 h-4"/></button></div>)}</div>
    </section>
    <section className="space-y-3 border-t border-slate-200 pt-5">
      <div className="flex items-center justify-between"><h3 className="text-sm font-bold text-slate-800">Additional questions</h3><button type="button" className="text-xs font-bold text-blue-700 inline-flex items-center gap-1" onClick={() => change({ ...form, customQuestions: [...form.customQuestions, { id: crypto.randomUUID().replace(/-/g, ""), service: "All", label: "", type: "text", options: [], required: false }] })}><Plus className="w-4 h-4"/>Add question</button></div>
      <p className="text-xs text-slate-500">Add questions for every service or one specific area. Answers appear in the customer request in the CRM.</p>
      {form.customQuestions.map((item, index) => {
        const update = (patch: Partial<SmartQuestion>) => change({ ...form, customQuestions: form.customQuestions.map((q, i) => i === index ? { ...q, ...patch } : q) });
        return <div key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex justify-between items-center"><strong className="text-xs text-slate-700">Question {index + 1}</strong><button type="button" aria-label={`Remove question ${index + 1}`} className="text-rose-600" onClick={() => change({ ...form, customQuestions: form.customQuestions.filter((_, i) => i !== index) })}><Trash2 className="w-4 h-4"/></button></div>
          <input aria-label={`Question ${index + 1} label`} className={inputClass} placeholder="Question shown to customers" value={item.label} onChange={event => update({ label: event.target.value })}/>
          <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold text-slate-700">Service<select className={inputClass} value={item.service} onChange={event => update({ service: event.target.value })}>{["All", ...form.serviceChoices].map(value => <option key={value} value={value}>{value}</option>)}</select></label><label className="text-xs font-semibold text-slate-700">Answer type<select className={inputClass} value={item.type} onChange={event => update({ type: event.target.value as SmartQuestion["type"] })}>{[["text", "Short text"], ["textarea", "Long text"], ["number", "Number"], ["single", "One choice"], ["multiple", "Multiple choices"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div>
          {["single", "multiple"].includes(item.type) && <label className="block text-xs font-semibold text-slate-700">Choices, one per line<textarea className={inputClass} rows={4} value={item.options.join("\n")} onChange={event => update({ options: event.target.value.split("\n") })}/></label>}
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={item.required} onChange={event => update({ required: event.target.checked })}/>Required</label>
        </div>;
      })}
    </section>
    </>}
    </fieldset>
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <button type="button" onClick={save} disabled={saving || !dirty} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save form
      </button>
      <button type="button" disabled={saving} onClick={() => change(view === "job"
        ? { ...form, job: structuredClone(DEFAULT_JOB_CHECKLIST_SETTINGS) }
        : { ...structuredClone(DEFAULT_CHECKLIST_FORM), job: form.job })}
        className="text-xs font-semibold text-slate-600 hover:underline">Restore defaults</button>
      {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
      {message && <span role="status" className="text-xs text-slate-700">{message}</span>}
    </div>
  </div>;
}
