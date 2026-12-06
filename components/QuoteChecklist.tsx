"use client";

import type { ReactNode } from "react";
import { includesJobBalcony, type Checklist } from "@/lib/quoteJobChecklist";
import { DEFAULT_JOB_CHECKLIST_SETTINGS, JOB_CHOICE_LABELS, type JobChecklistSettings } from "@/lib/jobChecklistSettings";
import { QUOTE_TILE_SIZES, type QuoteBalcony } from "@/lib/quoteBalconies";

const YES_NO = ["Yes", "No"];
const req = <span className="text-red-600" aria-hidden="true">*</span>;

export { emptyChecklist, type Checklist } from "@/lib/quoteJobChecklist";

const checklistGrid = "grid grid-cols-1 gap-x-4 gap-y-2 @min-[440px]:grid-cols-2";
const checklistColumn = "flex min-w-0 flex-col gap-2 @min-[440px]:[&>section]:flex @min-[440px]:[&>section]:grow @min-[440px]:[&>section]:flex-col @min-[440px]:[&>section]:justify-center";
const sectionStyle = "min-w-0 rounded-lg border border-[#DBE3F0] px-2.5 py-1.5";

function ChecklistChoices({ id, title, options, selected, onToggle, multiple = false, required = false, error, readOnly, sectionNumber, children, hideTitle = false, compact = false, optionLabels = JOB_CHOICE_LABELS }: {
  id: string;
  title: string;
  options: readonly string[];
  selected: readonly string[];
  onToggle: (option: string) => void;
  multiple?: boolean;
  required?: boolean;
  error?: string;
  readOnly: boolean;
  sectionNumber?: number;
  children?: ReactNode;
  hideTitle?: boolean;
  compact?: boolean;
  optionLabels?: Record<string, string>;
}) {
  const Title = sectionNumber ? "h3" : "span";
  const titleId = `${id}-title`;
  const choices = (
    <div
      role="group"
      aria-labelledby={titleId}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`flex min-w-0 flex-wrap items-center ${compact ? "gap-x-1.5" : "gap-x-2.5"}`}
    >
      <Title id={titleId} className={hideTitle ? "sr-only" : `min-w-0 max-w-full py-0.5 text-[13px] ${sectionNumber ? "font-bold text-[#001F97]" : "font-semibold text-neutral-800"}`}>
        {sectionNumber && `${sectionNumber}. `}{title} {required && req}
        {!multiple && <span className="sr-only"> (choose one{required ? ", required" : ""})</span>}
      </Title>
      {options.map((option) => (
        <label key={option} className={`inline-flex min-h-7 max-w-full has-[:enabled]:cursor-pointer items-center ${compact ? "gap-1" : "gap-1.5"} py-0.5 text-[13px] leading-snug text-neutral-700 hover:text-[#001F97]`}>
          <input
            type="checkbox"
            aria-invalid={error ? true : undefined}
            disabled={readOnly}
            checked={selected.includes(option)}
            onChange={() => onToggle(option)}
            className="h-4 w-4 shrink-0 accent-[#001F97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F63CC]"
          />
          {optionLabels[option] ?? option}
        </label>
      ))}
      {error && <p id={`${id}-error`} role="alert" className="basis-full text-xs text-red-700">{error}</p>}
    </div>
  );
  return sectionNumber ? <section className={sectionStyle}>{choices}{children}</section> : <>{choices}{children}</>;
}

function Section({ number, title, children, required = false }: { number: number; title: string; children?: ReactNode; required?: boolean }) {
  return (
    <section className={sectionStyle}>
      <h3 className="mb-1 text-[13px] font-bold text-[#001F97]">{number}. {title}{required && <> {req}</>}</h3>
      {children || <p className="text-xs text-neutral-500">Not applicable</p>}
    </section>
  );
}

function BalconyFields({ id, number, title, balcony, errors, onChange, onRemove, settings }: {
  id: string;
  number?: number;
  title: string;
  balcony: QuoteBalcony;
  errors?: { leakage?: string; area?: string };
  onChange?: (patch: Partial<QuoteBalcony>) => void;
  onRemove?: () => void;
  settings: JobChecklistSettings;
}) {
  const readOnly = !onChange;
  return (
    <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-leakage`} title={title} sectionNumber={number}
      options={readOnly && balcony.leakage === "Not sure" ? [...YES_NO, "Not sure"] : YES_NO}
      selected={[balcony.leakage]} readOnly={readOnly} error={errors?.leakage}
      onToggle={(option) => onChange?.({ leakage: balcony.leakage === option ? "" : option })}>
      <label className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
        <span>{settings.copy.balconyArea}</span>
        <input id={`${id}-area`} type="text" aria-invalid={!!errors?.area} value={balcony.area}
          aria-describedby={errors?.area ? `${id}-area-error` : undefined}
          placeholder={readOnly ? undefined : settings.copy.balconyAreaPlaceholder}
          onChange={(event) => onChange?.({ area: event.target.value })} readOnly={readOnly}
          className="h-8 w-28 rounded-lg border border-[#DBE3F0] px-2 text-[13px] placeholder:text-neutral-500" />
      </label>
      {errors?.area && <p id={`${id}-area-error`} role="alert" className="text-xs text-red-700">{errors.area}</p>}
      <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-tile-sizes`} title={settings.copy.balconyTileSize}
        options={readOnly ? [...new Set([...QUOTE_TILE_SIZES, ...balcony.tileSizes])] : QUOTE_TILE_SIZES}
        selected={balcony.tileSizes} readOnly={readOnly} multiple
        onToggle={(option) => onChange?.({ tileSizes: toggleOption(balcony.tileSizes, option) })} />
      {onRemove && number !== undefined && (
        <button type="button" onClick={onRemove} className="mt-1 self-start text-xs font-semibold text-red-700 underline">Remove balcony {number - 12}</button>
      )}
    </ChecklistChoices>
  );
}

function toggleOption(options: string[], option: string) {
  return options.includes(option) ? options.filter((value) => value !== option) : [...options, option];
}

function Count({ title, value, onChange, compact = false }: { title: string; value: string; onChange?: (value: string) => void; compact?: boolean }) {
  const count = Number(value) || 0;
  const buttonWidth = compact ? "w-6" : "w-8";
  return (
    <div className={`flex flex-wrap items-center gap-y-1 ${compact ? "gap-x-1" : "gap-x-2"}`}>
      <p className="text-xs font-semibold">{title}</p>
      {onChange ? (
        <div className="inline-flex overflow-hidden rounded-lg border border-[#DBE3F0]">
          <button type="button" aria-label={`Decrease ${title.toLowerCase()}`} disabled={count <= 0}
            onClick={() => onChange(String(count - 1))} className={`h-8 ${buttonWidth} bg-[#EEF3FF] font-bold disabled:opacity-40`}>−</button>
          <output aria-live="polite" aria-label={title} className={`${compact ? "min-w-5" : "min-w-9"} px-1 text-center text-sm leading-8`}>{count}</output>
          <button type="button" aria-label={`Increase ${title.toLowerCase()}`}
            onClick={() => onChange(String(count + 1))} className={`h-8 ${buttonWidth} bg-[#EEF3FF] font-bold`}>+</button>
        </div>
      ) : <p className="text-sm">{value || "0"}</p>}
    </div>
  );
}

export default function QuoteChecklist({ id, checklist, leaking, errors = {}, onChange, onLeakChange, photos, additionalBalconies = [], onBalconiesChange, sectionsOnly = false, settings = DEFAULT_JOB_CHECKLIST_SETTINGS }: {
  id: string;
  checklist: Checklist;
  leaking: string;
  errors?: Record<string, string>;
  onChange?: (patch: Partial<Checklist>) => void;
  onLeakChange?: (value: string) => void;
  photos?: ReactNode;
  additionalBalconies?: QuoteBalcony[];
  onBalconiesChange?: (balconies: QuoteBalcony[]) => void;
  sectionsOnly?: boolean;
  settings?: JobChecklistSettings;
}) {
  const readOnly = !onChange;
  const balconyOnly = checklist.location === "Balcony";
  const showBalcony = includesJobBalcony(checklist, additionalBalconies);
  const showShower = !balconyOnly;
  const joints = ["Inside", "Outside"];
  const bothVertical = joints.every((joint) => checklist.verticalJoints.includes(joint));
  const bothHorizontal = joints.every((joint) => checklist.horizontalJoints.includes(joint));

  function single(key: { [K in keyof Checklist]: Checklist[K] extends string ? K : never }[keyof Checklist], title: string, options: string[], { required = false, sectionNumber, hideTitle }: { required?: boolean; sectionNumber?: number; hideTitle?: boolean } = {}) {
    return <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-${key}`} title={title} options={readOnly && checklist[key] ? [...new Set([...options, checklist[key]])] : options} selected={[checklist[key]]}
      onToggle={(option) => onChange?.({ [key]: checklist[key] === option ? "" : option })}
      readOnly={readOnly} required={required} error={errors[key]} sectionNumber={sectionNumber} hideTitle={hideTitle} />;
  }

  function multiple(key: { [K in keyof Checklist]: Checklist[K] extends string[] ? K : never }[keyof Checklist], title: string, options: string[], { legacy = [], sectionNumber, hideTitle, compact }: { legacy?: string[]; sectionNumber?: number; hideTitle?: boolean; compact?: boolean } = {}) {
    const selected = checklist[key].length ? checklist[key] : legacy;
    return <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-${key}`} title={title} options={readOnly ? [...new Set([...options, ...selected])] : options} selected={selected}
      onToggle={(option) => onChange?.({ [key]: toggleOption(selected, option) })}
      readOnly={readOnly} multiple sectionNumber={sectionNumber} hideTitle={hideTitle} compact={compact} />;
  }

  function note(key: "notes" | "leakNotes" | "workDetails" | "summaryNotes", title: string, placeholder: string) {
    return (
      <label className="grid gap-y-1 py-0.5 text-xs font-semibold text-neutral-800">
        <span>{title}</span>
        <textarea rows={1} maxLength={1000} value={checklist[key]} readOnly={readOnly}
          placeholder={readOnly ? undefined : placeholder}
          onChange={(event) => onChange?.({ [key]: event.target.value })}
          className="block min-h-8 min-w-0 w-full resize-y rounded-lg border border-[#DBE3F0] bg-[#FBFCFE] px-2 py-1.5 text-[13px] font-normal placeholder:text-neutral-500 [field-sizing:content]" />
      </label>
    );
  }

  return (
    <div className="@container min-w-0">
      <div className={checklistGrid}>
        <div className={checklistColumn}>
          {showShower ? (
            <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-leaking`} title={settings.copy.showerLeakage} sectionNumber={1}
              options={readOnly && leaking === "Not sure" ? [...YES_NO, leaking] : YES_NO}
              selected={[leaking]} onToggle={(option) => onLeakChange?.(leaking === option ? "" : option)}
              readOnly={readOnly} error={errors.leaking}>
              <ChecklistChoices
                optionLabels={settings.optionLabels}
                id={`${id}-location`}
                title={settings.copy.location}
                options={["Ensuite shower", "Main bathroom shower", "Inside shower", "Outside shower", ...(readOnly && checklist.location === "Other shower" ? ["Other shower"] : [])]}
                selected={[checklist.location, ...checklist.leakAreas]}
                onToggle={(option) => {
                  if (option === "Inside shower" || option === "Outside shower") {
                    onChange?.({ leakAreas: toggleOption(checklist.leakAreas, option) });
                  } else {
                    onChange?.({ location: checklist.location === option ? "" : option });
                  }
                }}
                readOnly={readOnly}
                error={errors.location}
                multiple
              />
              {note("leakNotes", settings.copy.leakNotes, settings.copy.leakNotesPlaceholder)}
            </ChecklistChoices>
          ) : <Section number={1} title={settings.copy.showerLeakage} />}
          {!settings.hiddenSections.includes("showerType") && (showShower ? single("showerType", settings.copy.showerType, ["Single", "Double", "Extended"], { sectionNumber: 2 }) : (
            <Section number={2} title={settings.copy.showerType} />
          ))}
          {!settings.hiddenSections.includes("wallHeight") && (showShower ? single("wallHeight", settings.copy.wallHeight, ["To screen (~2.1 m)", "To ceiling", "Above screen"], { sectionNumber: 3 }) : (
            <Section number={3} title={settings.copy.wallHeight} />
          ))}
          <Section number={4} title={settings.copy.work} required>
            {single("work", "Work", ["Silicone only", "Grout only", "Grout and silicone"], { required: true, hideTitle: true })}
            {showShower && single("showerScope", settings.copy.showerScope, ["Walls and floor", "Floor only", "Walls only"])}
            {showShower && note("workDetails", settings.copy.workDetails, settings.copy.workDetailsPlaceholder)}
          </Section>
          {!settings.hiddenSections.includes("wallCount") && <Section number={5} title={settings.copy.wallCount}>
            {showShower && <Count title={settings.copy.wallCountInput} value={checklist.wallCount} onChange={onChange && ((wallCount) => onChange({ wallCount }))} />}
          </Section>}
        </div>
        <div className={checklistColumn}>
          {!settings.hiddenSections.includes("tileSize") && (showShower ? multiple("tileSizes", settings.copy.tileSize, QUOTE_TILE_SIZES, { legacy: checklist.tileSize ? [checklist.tileSize] : [], sectionNumber: 6 }) : (
            <Section number={6} title={settings.copy.tileSize} />
          ))}
          {!settings.hiddenSections.includes("mosaic") && (showShower ? single("mosaic", settings.copy.mosaic, YES_NO, { sectionNumber: 7 }) : (
            <Section number={7} title={settings.copy.mosaic} />
          ))}
          {!settings.hiddenSections.includes("screen") && (showShower ? single("screen", settings.copy.screen, ["Frameless", "Semi-frameless"], { sectionNumber: 8 }) : (
            <Section number={8} title={settings.copy.screen} />
          ))}
          {!settings.hiddenSections.includes("siliconeJoints") && <Section number={9} title={settings.copy.siliconeJoints}>
            {showShower && <>
              <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-vertical-joints`} title={settings.copy.verticalJoints} options={[...joints, "Both"]}
                selected={bothVertical ? ["Both"] : checklist.verticalJoints}
                onToggle={(option) => onChange?.({
                  verticalJoints: option === "Both" ? (bothVertical ? [] : joints) : (bothVertical ? [option] : toggleOption(checklist.verticalJoints, option)),
                })}
                readOnly={readOnly} />
              <ChecklistChoices optionLabels={settings.optionLabels} id={`${id}-horizontal-joints`} title={settings.copy.horizontalJoints} options={[...joints, "Both"]}
                selected={bothHorizontal ? ["Both"] : checklist.horizontalJoints}
                onToggle={(option) => onChange?.({
                  horizontalJoints: option === "Both" ? (bothHorizontal ? [] : joints) : (bothHorizontal ? [option] : toggleOption(checklist.horizontalJoints, option)),
                })}
                readOnly={readOnly} />
            </>}
            {readOnly && checklist.siliconeJoints && <p className="text-xs">{checklist.siliconeJoints}</p>}
          </Section>}
          {!settings.hiddenSections.includes("damagedTiles") && <Section number={10} title={settings.copy.damagedTiles}>
            <div className="flex flex-wrap items-center gap-x-1">
              <Count title={settings.copy.wallTiles} value={checklist.wallTiles} onChange={onChange && ((wallTiles) => onChange({ wallTiles }))} compact />
              {multiple("wallTileActions", "Wall tile work", ["Repair", "Replace"], { hideTitle: true, compact: true })}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1">
              <Count title={settings.copy.floorTiles} value={checklist.floorTiles} onChange={onChange && ((floorTiles) => onChange({ floorTiles }))} compact />
              {multiple("floorTileActions", "Floor tile work", ["Repair", "Replace"], { hideTitle: true, compact: true })}
            </div>
            {readOnly && (checklist.tileActions.length > 0 || checklist.tileAction) && (
              <p className="text-xs">Tile work: {[...new Set([...checklist.tileActions, checklist.tileAction].filter(Boolean))].join(", ")}</p>
            )}
          </Section>}
          {!settings.hiddenSections.includes("additional") && <Section number={11} title={settings.copy.additional}>
            {multiple("additional", settings.copy.alsoQuote, [...new Set([...settings.additionalAreas, ...checklist.additional])])}
            {note("notes", settings.copy.notes, settings.copy.notesPlaceholder)}
          </Section>}
          <Section number={12} title={settings.copy.balcony}>
            <label className="inline-flex min-h-7 items-center gap-1.5 text-[13px] text-neutral-700 has-[:enabled]:cursor-pointer">
              <input type="checkbox" checked={showBalcony} disabled={readOnly}
                className="h-4 w-4 shrink-0 accent-[#001F97]"
                onChange={(event) => {
                  if (event.target.checked) {
                    onChange?.({ includeBalcony: "Yes" });
                    return;
                  }
                  onChange?.({
                    includeBalcony: "", balconyLeakage: "", balconyArea: "", balconyTileSize: "", balconyTileSizes: [],
                    ...(balconyOnly ? { location: "" } : {}),
                  });
                  if (balconyOnly) onLeakChange?.("");
                  if (additionalBalconies.length) onBalconiesChange?.([]);
                }} />
              {settings.copy.includeBalcony}
            </label>
            {showBalcony && (
              <BalconyFields settings={settings} id={`${id}-balcony`} title={settings.copy.balconyLeakage}
                balcony={{
                  leakage: checklist.balconyLeakage || (balconyOnly && readOnly ? leaking : ""),
                  area: checklist.balconyArea,
                  tileSizes: checklist.balconyTileSizes.length ? checklist.balconyTileSizes : checklist.balconyTileSize ? [checklist.balconyTileSize] : [],
                }}
                errors={{ leakage: errors.balconyLeakage, area: errors.balconyArea }}
                onChange={onChange && (({ leakage, area, tileSizes }) => {
                  if (leakage !== undefined) onChange({ balconyLeakage: leakage });
                  if (area !== undefined) onChange({ balconyArea: area });
                  if (tileSizes !== undefined) onChange({ balconyTileSizes: tileSizes, balconyTileSize: "" });
                })}
              />
            )}
          </Section>
        </div>
      </div>
      <QuoteChecklistQuestions id={id} settings={settings} answers={checklist.customAnswers ?? []} errors={errors}
        onChange={onChange && (customAnswers => onChange({ customAnswers }))} />
      {!sectionsOnly && <div className="mt-2 space-y-2">
        {!settings.hiddenSections.includes("photos") && settings.photoCategories.length > 0 && <Section number={13} title={settings.copy.photos}>
          {photos}
        </Section>}
        {additionalBalconies.map((balcony, index) => (
          <BalconyFields settings={settings} key={index} id={`${id}-balcony-${index + 2}`} number={index + 14} title={`${settings.copy.balconyLeakage} ${index + 2}`}
            balcony={balcony} errors={{ leakage: errors[`balcony-${index}-leakage`], area: errors[`balcony-${index}-area`] }}
            onChange={onBalconiesChange && ((patch) => onBalconiesChange(additionalBalconies.map((item, i) => i === index ? { ...item, ...patch } : item)))}
            onRemove={onBalconiesChange && (() => onBalconiesChange(additionalBalconies.filter((_, i) => i !== index)))} />
        ))}
        {!settings.hiddenSections.includes("summaryNotes") && <div className={sectionStyle}>
          {note("summaryNotes", settings.copy.summaryNotes, settings.copy.summaryNotesPlaceholder)}
        </div>}
      </div>}
    </div>
  );
}

export function QuoteChecklistQuestions({ id, settings, answers, errors = {}, onChange }: {
  id: string; settings: JobChecklistSettings; answers: Checklist["customAnswers"];
  errors?: Record<string, string>; onChange?: (answers: Checklist["customAnswers"]) => void;
}) {
  const readOnly = !onChange;
  return settings.questions.length > 0 && <div className="mt-2 grid gap-2">
        {settings.questions.map(question => {
          const field = `custom-${question.id}`;
          const fieldId = `${id}-${field}`;
          const answer = (answers ?? []).find(item => item.id === question.id)?.value;
          const update = (value: string | string[]) => onChange?.([...(answers ?? []).filter(item => item.id !== question.id), { id: question.id, label: question.label, value }]);
          const attributes = {
            id: fieldId, value: typeof answer === "string" ? answer : "", readOnly,
            "aria-required": question.required, "aria-invalid": Boolean(errors[field]),
            "aria-describedby": errors[field] ? `${fieldId}-error` : undefined,
            className: "w-full rounded-lg border border-[#DBE3F0] bg-white px-2 py-1.5 text-[13px]",
          };
          if (question.type === "single" || question.type === "multiple") {
            const selected = Array.isArray(answer) ? answer : answer ? [answer] : [];
            return <div key={question.id} className={sectionStyle}>
              <ChecklistChoices id={fieldId} title={question.label} options={question.options} optionLabels={{}}
                selected={selected} readOnly={readOnly} required={question.required} error={errors[field]}
                multiple={question.type === "multiple"} onToggle={option =>
                  update(question.type === "multiple" ? toggleOption(selected, option) : selected.includes(option) ? "" : option)
                } />
            </div>;
          }
          return <div key={question.id} className={sectionStyle}>
            <label htmlFor={fieldId} className="mb-1 block text-xs font-semibold">{question.label} {question.required && req}</label>
            {question.type === "textarea"
              ? <textarea {...attributes} rows={2} maxLength={1000} onChange={event => update(event.target.value)} />
              : <input {...attributes} type={question.type} step={question.type === "number" ? "any" : undefined} onChange={event => update(event.target.value)} />}
            {errors[field] && <p id={`${fieldId}-error`} role="alert" className="text-xs text-red-700">{errors[field]}</p>}
          </div>;
        })}
      </div>;
}
