import Image from "next/image";
import { Camera, Check, X } from "lucide-react";
import { useState } from "react";
import Logo from "@/components/Logo";
import {
  cleanSmartAreas, SMART_QUOTE_AREAS, smartBalconySize, smartFieldVisible, smartQuoteErrors, smartQuoteGroups, type SmartQuoteArea,
} from "@/lib/smartQuoteChecklist";
import type { QUOTE_PHOTO_CATEGORIES } from "@/lib/quotePhotoCategories";
import { QUOTE_PHOTO_REQUIRED } from "@/lib/websiteQuoteIntake";

const control = "min-h-9 w-full min-w-0 rounded-lg border border-[#b9cde8] bg-white px-2 py-1 text-[13px] aria-invalid:border-red-600";
const choice = "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e1edfc] bg-[#f5f9ff] px-2 text-xs text-[#132443] has-[:checked]:border-[#9bd5ad] has-[:checked]:bg-[#eaf8ef] has-[:checked]:font-semibold has-[:checked]:text-[#08763c]";
const showerImages: Record<string, string> = {
  "Single Shower": "single-shower", "Extended Shower": "extended-shower", "Double Shower": "double-shower",
};
const references: Record<string, { image: string; alt: string; wide?: boolean }> = {
  "balcony-location": { image: "balcony-full-view", alt: "Full view balcony", wide: true },
  "balcony-size": { image: "balcony", alt: "Balcony tiled floor" },
  "balcony-leak": { image: "balcony-full-view", alt: "Balcony leakage and tiled floor reference" },
  "balcony-tiles": { image: "cracked-balcony-tile", alt: "Cracked balcony floor tile" },
  "floor-work": { image: "bathroom-floor", alt: "Bathroom floor tiles", wide: true },
  "floor-tiles": { image: "cracked-bathroom-tile", alt: "Cracked and loose bathroom floor tile example" },
  "floor-details": { image: "bathroom-floor", alt: "Bathroom floor tiles" },
};
const uploads: Record<string, { category: (typeof QUOTE_PHOTO_CATEGORIES)[number]; hint: string }> = {
  shower: { category: "Shower Area Inside", hint: "Shower full view and close-up photos" },
  "shower-work": { category: "Outside Shower, Bath & Walls", hint: "Photos showing the areas and type of work required" },
  "shower-leak": { category: "Cracked / Loose / Drummy / Lifted Tiles", hint: "Leakage, water marks and tile photos" },
  "balcony-location": { category: "Balcony Full View", hint: "Balcony full-view photo" },
  "balcony-leak": { category: "Balcony Full View Damaged / Leaking Area", hint: "Leakage and water mark photos" },
  "floor-work": { category: "Outside Shower, Bath & Walls", hint: "Photos of the bathroom floor" },
  "other-details": { category: "Other Areas (Bathtub, Niche, Kitchen, Vanity etc.)", hint: "Kitchen, bathtub, vanity, basin or other area photos" },
};
const imagePath = (name: string) => `/quote-checklist/${name}.jpg`;

function headerTone(complete: boolean, invalid: boolean) {
  if (invalid) return "bg-linear-to-r from-[#a51f2b] to-[#d83b43]";
  return complete ? "bg-linear-to-r from-[#08743b] to-[#1a9a50]" : "bg-linear-to-r from-[#07358f] to-[#0877df]";
}

type Group = ReturnType<typeof smartQuoteGroups>[number];
type Field = Group["fields"][number];
type Answer = SmartQuoteArea["answers"][string];
type SectionPhoto = { area: number; group: string; name: string; preview: string; index: number };
export type SmartPhotoReminder = {
  area: number;
  areaLabel: string;
  group: "shower" | "shower-leak" | "balcony-leak";
  title: string;
};

export function smartPhotoReminders(areas: SmartQuoteArea[]): SmartPhotoReminder[] {
  return areas.flatMap(({ type, answers }, area) => {
    const reminders: SmartPhotoReminder[] = [];
    const shower = type === "Ensuite" || type === "Main Bathroom";
    if (shower) reminders.push({ area, areaLabel: type, group: "shower", title: "Section 4 · Shower photos" });
    if (answers.leaking === "Yes" && (shower || type === "Balcony")) {
      reminders.push({
        area, areaLabel: type, group: shower ? "shower-leak" : "balcony-leak",
        title: shower ? "Section 8 · Leakage photos" : "Section 3 · Balcony leakage photos",
      });
    }
    return reminders;
  });
}

export const smartPhotoInputId = (id: string, area: number, group: string) => `${id}smart-${area}-${group}-photo`;

function FieldControl({ field, id, answer, error, onChange, inline = false }: {
  field: Field; id: string; answer?: Answer; error?: string; onChange: (answer: Answer) => void; inline?: boolean;
}) {
  const value = typeof answer === "string" ? answer : field.minimum === 0 ? "0" : "";
  const attrs = {
    id, value, className: control, "aria-required": field.required,
    "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined,
  };
  const photoChoices = field.key === "showerType";
  const radio = field.key === "wallHeight" || field.key === "selective";
  const joint = field.key === "vertical" || field.key === "horizontal";
  const minimum = field.minimum ?? 1;
  const count = Math.trunc(Number(value)) || 0;
  return (
    <div className="min-w-0">
      {field.options && field.key !== "leakDuration" ? (
        <div role={radio ? "radiogroup" : "group"} aria-labelledby={`${id}-label`} aria-describedby={attrs["aria-describedby"]}
          aria-required={radio ? field.required : undefined}
          className={`${field.key === "leaking" ? "flex flex-wrap items-center gap-2" : ""} ${error ? "rounded-lg border border-red-600 bg-red-50 p-1.5 text-[#132443]" : ""}`}>
          <span id={`${id}-label`} className={inline || photoChoices ? "sr-only" : field.key === "leaking" ? "text-xs font-semibold" : "mb-1 block text-xs font-semibold"}>{field.label}</span>
          <div className={photoChoices ? "grid grid-cols-3 gap-1.5" : field.key === "wallHeight" ? "grid grid-cols-2 gap-1.5" : field.key === "scope" ? "grid grid-cols-3 gap-1.5" : "flex flex-wrap gap-1.5"}>
            {field.options.map((option, optionIndex) => {
              const both = joint && value === field.options?.[2];
              const selected = Array.isArray(answer) ? answer : value ? [value] : [];
              const checked = (both && optionIndex < 2) || selected.includes(option);
              const toggle = () => {
                if (radio) {
                  onChange(option);
                } else if (joint && optionIndex < 2) {
                  const remaining = field.options![1 - optionIndex];
                  onChange(both ? remaining : value === remaining ? field.options![2] : checked ? "" : option);
                } else {
                  onChange(field.kind === "multi"
                    ? checked ? selected.filter(item => item !== option) : [...selected, option]
                    : checked ? "" : option);
                }
              };
              return <label key={option} className={`${choice} ${photoChoices ? "min-w-0 flex-col items-stretch overflow-hidden p-0" : ""} ${field.key === "wallHeight" || field.key === "scope" ? "min-w-0" : ""}`}>
                {photoChoices && <Image src={imagePath(showerImages[option])} alt="" width={130} height={76} unoptimized className="h-16 w-full object-cover" />}
                <span className={photoChoices ? "flex items-center gap-1 px-1.5 pb-1.5" : "contents"}>
                  <input type={radio ? "radio" : "checkbox"} name={radio ? id : undefined}
                    className="size-3.5 shrink-0 accent-[#168343]" checked={checked} aria-invalid={Boolean(error)}
                    aria-describedby={attrs["aria-describedby"]} onChange={toggle} />
                  {option}
                </span>
              </label>;
            })}
          </div>
        </div>
      ) : (
        <div>
          <label htmlFor={id} className={inline ? "sr-only" : "mb-1 block text-xs font-semibold"}>{field.label}</label>
          {field.options ? <select {...attrs} onChange={event => onChange(event.target.value)}>
            <option value="">Select duration</option>
            {field.options.map(option => <option key={option}>{option}</option>)}
          </select> : field.kind === "textarea" ? (
            <textarea {...attrs} placeholder={field.placeholder} rows={2} maxLength={1000} onChange={event => onChange(event.target.value)} />
          ) : field.kind === "count" ? (
            <div className={`flex ${field.key === "walls" ? "w-full" : "max-w-36"}`}>
              <button type="button" aria-label={`Decrease: ${field.label}`} disabled={count <= minimum}
                onClick={() => onChange(String(Math.max(minimum, count - 1)))}
                className="w-8 shrink-0 rounded-l-lg border border-[#b9cde8] bg-[#edf5ff] text-[#0755bd] disabled:opacity-50">−</button>
              <input {...attrs} className={control + " rounded-none border-x-0 px-0 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"}
                placeholder={field.placeholder} type="number" min={minimum} max={9999} step={1} onChange={event => onChange(event.target.value)} />
              <button type="button" aria-label={`Increase: ${field.label}`} disabled={count >= 9999}
                onClick={() => onChange(String(Math.max(minimum, count + 1)))}
                className="w-8 shrink-0 rounded-r-lg border border-[#b9cde8] bg-[#edf5ff] text-[#0755bd] disabled:opacity-50">+</button>
            </div>
          ) : (
            <input {...attrs} placeholder={field.placeholder} type={field.kind ? "number" : "text"} min={field.kind === "decimal" ? 0.1 : 0}
              step={field.kind === "decimal" ? 0.1 : 1} maxLength={1000} onChange={event => onChange(event.target.value)} />
          )}
        </div>
      )}
      {error && <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}
export default function SmartQuoteChecklist({ id, areas, errors, onChange, photos, onAddPhotos, onRemovePhoto, equalWidthAreaOptions, needsPhoto, showMissingPhoto }: {
  id: string;
  areas: SmartQuoteArea[];
  errors: Record<string, string>;
  onChange: (areas: SmartQuoteArea[], resetArea?: number, removed?: boolean) => void;
  photos: SectionPhoto[];
  onAddPhotos: (files: FileList, category: string, area: number, group: string) => void;
  onRemovePhoto: (index: number) => void;
  equalWidthAreaOptions?: boolean;
  needsPhoto: boolean;
  showMissingPhoto: boolean;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const currentErrors = smartQuoteErrors(cleanSmartAreas(areas));
  const firstArea = areas.findIndex(area => area.type);
  const firstUpload = needsPhoto && firstArea >= 0
    ? smartQuoteGroups(areas[firstArea].type).find(group => uploads[group.id])
    : undefined;
  const areaColumns = equalWidthAreaOptions ? "grid-cols-5" : "grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,2fr)] items-center";
  const areaOptionPadding = equalWidthAreaOptions ? "px-2 py-2" : "min-w-0 px-1.5 py-1 leading-tight";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 rounded-xl border-b-[3px] border-[#0877df] bg-linear-to-r from-white to-[#e6f2ff] p-2">
        <Logo className="shrink-0" imageClassName="h-10 w-auto max-w-24 object-contain" />
        <div className="min-w-0 flex-1 text-center">
          <h3 className="text-base font-bold text-[#082e83]">Complete Our Checklist &amp; Get Your Quote</h3>
          <p className="mt-1 inline-block rounded-full bg-linear-to-r from-[#e77700] to-[#d45400] px-2.5 py-0.5 text-xs font-bold text-white">Receive Your Quote the Same Day!</p>
        </div>
      </div>
      <p className="text-center text-xs text-slate-600">Select an area and complete its checklist. Tap a checked box again to unselect it.</p>
      {areas.map(({ type, answers }, index) => {
        const prefix = `smart-${index}-`;
        const update = (area: SmartQuoteArea) => onChange(areas.map((item, i) => i === index ? area : item));
        const choose = (option: SmartQuoteArea["type"]) => {
          if (type !== option) {
            onChange(areas.map((item, i) => i === index ? { type: option, answers: {} } : item), index);
          }
        };
        const areaError = errors[prefix + "type"];
        return (
          <section key={index} className="space-y-2 rounded-xl border border-[#d5e6fc] bg-[#f7fbff] p-2" aria-label={index ? `Additional area ${index}` : "Main area"}>
            <div className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-white ${headerTone(Boolean(type), Boolean(areaError))}`}>
              <h4 id={id + prefix + "title"} className="text-sm font-bold">{index ? "＋ Add Another Area" : "1. Select Area"}</h4>
              {index > 0 && <button type="button" onClick={() => onChange(areas.filter((_, i) => i !== index), index, true)}
                className="rounded px-1.5 py-1 text-xs font-semibold text-white underline" aria-label={`Remove additional area ${index}`}>Remove Area</button>}
              {index === 0 && <span aria-hidden="true" className="font-bold">{type ? "✓" : areaError ? "!" : "○"}</span>}
            </div>
            <div role="group" aria-labelledby={id + prefix + "title"}
              className={`grid ${areaColumns} gap-1.5 ${areaError ? "rounded-lg border border-red-600 bg-red-50 p-1.5" : ""}`}>
              {SMART_QUOTE_AREAS.map(option => (
                <button key={option} type="button" aria-pressed={type === option} data-checklist-invalid={areaError ? true : undefined}
                  title={option === "Others" ? "Kitchen, Bathtub, Vanity, Basin, Laundry etc." : undefined}
                  aria-describedby={areaError ? id + prefix + "type-error" : undefined}
                  onClick={() => choose(option)}
                  className={`relative flex min-w-0 items-center rounded-lg border border-[#d5e6fc] bg-white text-left text-xs font-semibold aria-pressed:border-green-600 aria-pressed:bg-green-50${equalWidthAreaOptions ? "" : " min-h-9"}`}>
                  {type === option && <Check aria-hidden="true" className="absolute right-1 top-1 size-4 rounded-full bg-green-700 p-0.5 text-white" />}
                  <span className={`break-words ${areaOptionPadding}`}>{option === "Others" ? "Others (Kitchen, Bathtub, Vanity, Basin, Laundry etc.)" : option}</span>
                </button>
              ))}
            </div>
            {index === 0 && <p className="text-xs text-slate-600">Select one area. To quote additional areas, use “Add Another Area” below.</p>}
            {areaError && <p id={id + prefix + "type-error"} role="alert" className="text-xs text-red-700">{areaError}</p>}
            {type && <h4 className="px-1 text-sm font-bold text-[#07358f]">{type} Checklist</h4>}
            <div className="grid min-w-0 grid-cols-6 items-start gap-2">
              {smartQuoteGroups(type).map(group => {
                const sectionId = id + prefix + group.id;
                const reference = references[group.id];
                const upload = uploads[group.id];
                const sectionPhotos = photos.filter(photo => photo.area === index && photo.group === group.id);
                const photoRequiredHere = index === firstArea && group === firstUpload;
                const photoInvalid = photoRequiredHere && showMissingPhoto;
                const photoInputId = smartPhotoInputId(id, index, group.id);
                const photoInput = upload && (
                  <input id={photoInputId} className="sr-only" type="file" accept="image/*" multiple
                    aria-invalid={photoInvalid || undefined} aria-describedby={photoInvalid ? photoInputId + "-error" : undefined}
                    onChange={event => {
                    if (event.target.files?.length) onAddPhotos(event.target.files, upload.category, index, group.id);
                    event.target.value = "";
                  }} />
                );
                const invalid = photoInvalid || group.fields.some(field => errors[prefix + field.key]);
                const valid = !group.fields.some(field => currentErrors[prefix + field.key]);
                const active = group.fields.some(field => smartFieldVisible(field, answers) && answers[field.key]?.length) || sectionPhotos.length > 0;
                const complete = valid && Boolean(active);
                const open = invalid || !collapsed[sectionId];
                const inlineWork = group.id === "shower-work" ? group.fields[0] : undefined;
                const full = ["shower", "shower-work", "joints", "shower-tiles", "shower-leak", "other-details"].includes(group.id);
                const sectionWidth = group.id === "walls" ? "col-span-2" : group.id === "wall-height" ? "col-span-4" : type === "Balcony" || full ? "col-span-full" : "col-span-3";
                const renderField = (field: Field, inline = false) => (
                  <FieldControl field={field} id={id + prefix + field.key} answer={answers[field.key]} error={errors[prefix + field.key]} inline={inline}
                    onChange={value => {
                      const nextAnswers = { ...answers, [field.key]: value };
                      if (field.key === "selective" && value === "Yes") delete nextAnswers.scope;
                      if (field.key === "scope" && value) nextAnswers.selective = "No";
                      update({ type, answers: nextAnswers });
                    }} />
                );
                return (
                  <section key={group.id} data-smart-photo-section={upload ? true : undefined} className={`min-w-0 overflow-hidden rounded-lg border ${invalid ? "border-red-500" : "border-[#d5e6fc]"} ${sectionWidth}`}>
                    <div className={`flex flex-wrap items-center gap-1.5 px-2 py-1 text-white ${headerTone(complete, invalid)}`}>
                      <button type="button" aria-expanded={open} aria-controls={sectionId} onClick={() => setCollapsed(current => ({ ...current, [sectionId]: open }))}
                        className="flex min-h-7 grow items-center justify-between gap-2 text-left text-xs font-bold">
                        {group.title}<span aria-hidden="true" className="text-sm">{invalid ? "!" : complete ? "✓" : "○"}</span>
                      </button>
                      {inlineWork && renderField(inlineWork, true)}
                    </div>
                    <div id={sectionId} hidden={!open} className="bg-white p-2">
                      <div className={`grid min-w-0 gap-2 ${group.id === "shower-leak" ? "grid-cols-3" : "grid-cols-2"}`}>
                        {reference && <div className="col-span-full">
                          <Image src={imagePath(reference.image)} alt={reference.alt} width={reference.wide ? 480 : 96} height={reference.wide ? 125 : 56}
                            unoptimized className={reference.wide ? "h-20 w-full rounded-md object-cover" : "h-14 w-24 rounded-md object-cover"} />
                        </div>}
                        {group.fields.filter(field => field !== inlineWork && !field.inlineWith && smartFieldVisible(field, answers)).map(field => {
                          const actions = group.fields.find(candidate => candidate.inlineWith === field.key && smartFieldVisible(candidate, answers));
                          if (actions) return (
                            <div key={field.key} className={group.id === "shower-tiles" ? "col-span-1 min-w-0" : "col-span-full"}>
                              <p className="mb-1 text-xs font-semibold">{field.label}</p>
                              <div className="flex flex-wrap items-start gap-2">
                                <div className="w-28">{renderField(field, true)}</div>
                                {renderField(actions, true)}
                              </div>
                            </div>
                          );
                          const leakFollowUp = group.id === "shower-leak" && ["leakReport", "leakLoose", "leakCracked"].includes(field.key);
                          return <div key={field.key} className={field.compact || leakFollowUp ? "col-span-1" : "col-span-full"}>{renderField(field)}</div>;
                        })}
                        {group.id === "balcony-size" && <output className="col-span-full text-xs font-bold text-[#07358f]">Total Area {smartBalconySize(answers) || "0.00"} sq m</output>}
                        {upload && <div className="col-span-full space-y-1">
                          <label className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-md border border-dashed px-2 text-xs focus-within:outline ${photoInvalid ? "border-red-600 bg-red-50 text-red-800" : "border-[#428ee9] bg-[#f7fbff] text-[#0755bc]"}`}>
                            {photoInput}
                            <Camera aria-hidden="true" className="size-4 shrink-0" />
                            <span><strong>Add Photos</strong> <span className="text-slate-600">· {upload.hint}{photoRequiredHere ? " · At least one photo required" : ""}</span></span>
                          </label>
                          {photoInvalid && <p id={photoInputId + "-error"} role="alert" className="text-xs font-semibold text-red-700">{QUOTE_PHOTO_REQUIRED}</p>}
                          {sectionPhotos.length > 0 && <ul className="flex flex-wrap gap-1.5">
                            {sectionPhotos.map(photo => <li key={photo.preview} className="relative w-16 text-[10px]">
                              <Image src={photo.preview} alt="" width={64} height={44} unoptimized className="h-11 w-16 rounded object-cover" />
                              <span className="block truncate" title={photo.name}>{photo.name}</span>
                              <button type="button" className="absolute right-0 top-0 rounded bg-white p-1 text-red-700" aria-label={`Remove ${photo.name}`} onClick={() => onRemovePhoto(photo.index)}><X className="size-3" /></button>
                            </li>)}
                          </ul>}
                        </div>}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>
          </section>
        );
      })}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d5e6fc] bg-white p-2">
        <p className="text-xs text-slate-600">Add another Ensuite, Main Bathroom, Balcony, Bathroom Floor or Other Area</p>
        <button type="button" onClick={() => onChange([...areas, { type: "", answers: {} }])}
          className="min-h-9 rounded-lg bg-linear-to-r from-[#0753c8] to-[#087ce9] px-3 text-sm font-bold text-white">＋ Add Another Area</button>
      </div>
    </div>
  );
}
