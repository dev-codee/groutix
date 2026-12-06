import Image from "next/image";
import { Camera, Check } from "lucide-react";
import {
  SMART_QUOTE_AREAS, smartBalconySize, smartFieldVisible, smartQuoteGroups, type SmartQuoteArea,
} from "@/lib/smartQuoteChecklist";
import type { JobChecklistSection } from "@/lib/jobChecklistSettings";
import type { QUOTE_PHOTO_CATEGORIES } from "@/lib/quotePhotoCategories";

const control = "min-h-9 w-full min-w-0 rounded-lg border border-[#DBE3F0] bg-white px-2 py-1 text-[13px] aria-invalid:border-red-600";
const choice = "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DBE3F0] bg-white px-2 text-xs font-medium has-[:checked]:border-[#2F63CC] has-[:checked]:bg-[#EEF3FF]";
const areaImages = { Ensuite: "bathroom", "Main Bathroom": "bathroom", Balcony: "balcony", "Bathroom Floor": "bathroom-floor", Others: "" };
const showerImages: Record<string, string> = {
  "Single Shower": "single-shower", "Extended Shower": "extended-shower", "Double Shower": "double-shower",
};
const references: Record<string, { image: string; alt: string; wide?: boolean }> = {
  "shower-tiles": { image: "cracked-bathroom-tile", alt: "Cracked bathroom floor tile close-up" },
  "shower-leak": { image: "balcony", alt: "Water ingress and leakage area" },
  "balcony-location": { image: "balcony-full-view", alt: "Full view balcony", wide: true },
  "balcony-size": { image: "balcony", alt: "Balcony tiled floor" },
  "balcony-leak": { image: "balcony-full-view", alt: "Balcony leakage and tiled floor reference" },
  "balcony-tiles": { image: "cracked-balcony-tile", alt: "Cracked balcony floor tile" },
  "floor-work": { image: "bathroom-floor", alt: "Bathroom floor tiles", wide: true },
  "floor-tiles": { image: "cracked-bathroom-tile", alt: "Cracked and loose bathroom floor tile example" },
  "floor-details": { image: "bathroom-floor", alt: "Bathroom floor tiles" },
};
const uploads: Record<string, { category: (typeof QUOTE_PHOTO_CATEGORIES)[number]; hint: string }> = {
  shower: { category: "Shower Area Inside", hint: "Shower full view and close-ups" },
  "shower-work": { category: "Outside Shower, Bath & Walls", hint: "Areas and type of work required" },
  "shower-leak": { category: "Cracked / Loose / Drummy / Lifted Tiles", hint: "Leakage, water marks and tiles" },
  "balcony-location": { category: "Balcony Full View", hint: "Balcony full view" },
  "balcony-leak": { category: "Balcony Full View Damaged / Leaking Area", hint: "Leakage and water marks" },
  "other-details": { category: "Other Areas (Bathtub, Niche, Kitchen, Vanity etc.)", hint: "Kitchen, bathtub, vanity, basin or other area" },
};
const imagePath = (name: string) => `/quote-checklist/${name}.jpg`;

export default function SmartQuoteChecklist({ id, areas, errors, hiddenSections, onChange, onAddPhotos }: {
  id: string;
  areas: SmartQuoteArea[];
  errors: Record<string, string>;
  hiddenSections: JobChecklistSection[];
  onChange: (areas: SmartQuoteArea[]) => void;
  onAddPhotos?: (category: string) => void;
}) {
  return (
    <div className="space-y-2">
      {areas.map(({ type, answers }, index) => {
        const prefix = `smart-${index}-`;
        const update = (area: SmartQuoteArea) => onChange(areas.map((item, i) => i === index ? area : item));
        const size = type === "Balcony" ? smartBalconySize(answers) : "";
        return (
          <section key={index} className="space-y-2 rounded-xl border border-[#DBE3F0] bg-[#F8FAFF] p-2" aria-label={index ? `Additional area ${index}` : "Main area"}>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-linear-to-r from-[#001F97] to-[#176BC7] px-2.5 py-1.5 text-white">
              <h3 id={id + prefix + "title"} className="text-sm font-bold">{index ? `Select additional area ${index}` : "Select area"}</h3>
              {index > 0 && <button type="button" onClick={() => onChange(areas.filter((_, i) => i !== index))}
                className="rounded px-1.5 py-1 text-xs font-semibold text-white underline" aria-label={`Remove additional area ${index}`}>Remove</button>}
            </div>
            <div role="group" aria-labelledby={id + prefix + "title"} className="grid grid-cols-2 gap-1.5 @min-[440px]:grid-cols-5">
              {SMART_QUOTE_AREAS.map(option => (
                <button key={option} type="button" aria-pressed={type === option} data-checklist-invalid={errors[prefix + "type"] ? true : undefined}
                  aria-describedby={errors[prefix + "type"] ? id + prefix + "type-error" : undefined}
                  onClick={() => { if (type !== option) update({ type: option, answers: {} }); }}
                  className={`relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-[#DBE3F0] bg-white text-left text-xs font-semibold aria-pressed:border-green-600 aria-pressed:bg-green-50 ${option === "Others" ? "col-span-full justify-center @min-[440px]:col-span-1" : ""}`}>
                  {areaImages[option] && <Image src={imagePath(areaImages[option])} alt="" width={160} height={76} unoptimized className="h-14 w-full object-cover @min-[440px]:h-16" />}
                  {type === option && <Check aria-hidden="true" className="absolute right-1 top-1 size-4 rounded-full bg-green-700 p-0.5 text-white" />}
                  <span className="px-2 py-1.5">{option === "Others" ? "Others (Kitchen, Bathtub, Vanity, Basin, Laundry etc.)" : option}</span>
                </button>
              ))}
            </div>
            {errors[prefix + "type"] && <p id={id + prefix + "type-error"} role="alert" className="text-xs text-red-700">{errors[prefix + "type"]}</p>}
            {type && <h4 className="px-1 text-sm font-bold text-[#001F97]">{type} checklist</h4>}
            <div className="grid min-w-0 gap-2 @min-[520px]:grid-cols-2">
              {smartQuoteGroups(type, hiddenSections).map(group => {
                const reference = references[group.id];
                const upload = uploads[group.id];
                const fullSection = ["shower", "walls", "shower-work", "other-details"].includes(group.id);
                return (
                  <fieldset key={group.id} className={`grid min-w-0 content-start grid-cols-2 gap-x-2 gap-y-1.5 rounded-lg border border-[#DBE3F0] bg-white px-2 pb-2 ${fullSection ? "col-span-full" : ""}`}>
                    <legend className="px-1 text-xs font-bold text-[#001F97]">{group.title}</legend>
                    {reference && <a className={`col-span-full block overflow-hidden rounded-md ${reference.wide ? "" : "justify-self-start"}`} href={imagePath(reference.image)} target="_blank" rel="noreferrer">
                      <Image src={imagePath(reference.image)} alt={reference.alt} width={reference.wide ? 480 : 96} height={reference.wide ? 125 : 56}
                        unoptimized className={reference.wide ? "h-24 w-full object-cover" : "h-14 w-24 object-cover"} />
                    </a>}
                    {group.fields.filter(field => smartFieldVisible(field, answers)).map(field => {
                      const fieldId = id + prefix + field.key;
                      const error = errors[prefix + field.key];
                      const answer = answers[field.key];
                      const value = typeof answer === "string" ? answer : "";
                      const change = (answer: string | string[]) => update({ type, answers: { ...answers, [field.key]: answer } });
                      const attrs = {
                        id: fieldId, value, className: control, "aria-required": field.required,
                        "aria-invalid": Boolean(error), "aria-describedby": error ? `${fieldId}-error` : undefined,
                      };
                      const photoChoices = field.key === "showerType";
                      const binary = field.options?.length === 2 && field.options[0] === "Yes";
                      const checks = field.kind === "multi" || field.options?.length === 1 || field.key === "work" || photoChoices || binary;
                      const fullWidth = field.kind === "textarea" || field.key === "work" || field.key === "level" || photoChoices;
                      const span = fullWidth ? "col-span-full" : field.compact ? "col-span-1" : "col-span-full @min-[430px]:col-span-1";
                      return (
                        <div key={field.key} className={`min-w-0 ${span}`}>
                          {checks ? (
                            <div role="group" aria-labelledby={`${fieldId}-label`} aria-describedby={attrs["aria-describedby"]}>
                              <span id={`${fieldId}-label`} className={photoChoices || field.key === "work" ? "sr-only" : "mb-0.5 block text-xs font-semibold"}>{field.label}</span>
                              <div className={photoChoices ? "grid grid-cols-3 gap-1.5" : "flex flex-wrap gap-1"}>
                                {field.options!.map(option => {
                                  const selected = Array.isArray(answer) ? answer : value ? [value] : [];
                                  const checked = selected.includes(option);
                                  const radio = field.key === "work" || photoChoices || binary;
                                  return <label key={option} className={photoChoices ? `${choice} min-w-0 flex-col items-stretch overflow-hidden p-0` : choice}>
                                    {photoChoices && <Image src={imagePath(showerImages[option])} alt="" width={130} height={76} unoptimized className="h-16 w-full object-cover" />}
                                    <span className={photoChoices ? "flex items-center gap-1 px-1.5 pb-1.5" : "contents"}>
                                      <input type={radio ? "radio" : "checkbox"} name={radio ? fieldId : undefined} checked={checked} aria-invalid={Boolean(error)}
                                        onChange={() => change(field.kind === "multi" ? checked ? selected.filter(item => item !== option) : [...selected, option] : checked ? "" : option)} />
                                      {field.key === "selective" ? "Selective work (1, 2, 3 tiles height etc.)" : option}
                                    </span>
                                  </label>;
                                })}
                            </div>
                          </div>
                        ) : (
                          <label className="block text-xs font-semibold" htmlFor={fieldId}>
                            <span className="mb-0.5 block">{field.label}</span>
                            {field.options ? <select {...attrs} onChange={event => change(event.target.value)}>
                              <option value="">Select</option>
                              {field.options.map(option => <option key={option}>{option}</option>)}
                            </select> : field.kind === "textarea" ? (
                              <textarea {...attrs} placeholder={field.placeholder} rows={2} maxLength={1000} onChange={event => change(event.target.value)} />
                            ) : (
                              <input {...attrs} placeholder={field.placeholder} type={field.kind ? "number" : "text"} min={field.kind === "decimal" ? 0.1 : 0}
                                step={field.kind === "decimal" ? "any" : 1} maxLength={1000} onChange={event => change(event.target.value)} />
                            )}
                          </label>
                        )}
                        {error && <p id={`${fieldId}-error`} role="alert" className="text-xs text-red-700">{error}</p>}
                      </div>
                    );
                  })}
                  {size && group.id === "balcony-size" && <output className="col-span-full text-xs font-semibold text-[#001F97]">Total area {size} m²</output>}
                  {upload && onAddPhotos && <button type="button" onClick={() => onAddPhotos(upload.category)}
                    className="col-span-full flex min-h-9 items-center gap-2 rounded-md border border-dashed border-[#9CB9EA] bg-[#F8FAFF] px-2 text-left text-xs text-[#001F97]">
                    <Camera className="size-4 shrink-0" aria-hidden="true" />
                    <span><strong>Add photos</strong> <span className="text-slate-600">· {upload.hint} (optional)</span></span>
                  </button>}
                </fieldset>
              );
            })}
            </div>
          </section>
        );
      })}
      <button type="button" onClick={() => onChange([...areas, { type: "", answers: {} }])}
        className="min-h-9 w-full rounded-lg border border-[#2F63CC] bg-[#EEF3FF] px-2 text-[13px] font-semibold text-[#001F97]">+ Add another area</button>
    </div>
  );
}
