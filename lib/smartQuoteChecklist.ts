import type { JobChecklistAnswer } from "./jobChecklistSettings";

export const SMART_QUOTE_AREAS = ["Ensuite", "Main Bathroom", "Balcony", "Bathroom Floor", "Others"] as const;
export const SMART_QUOTE_KEY = "smartQuoteAreas";

type AreaType = (typeof SMART_QUOTE_AREAS)[number];
type Answer = string | string[];
export type SmartQuoteArea = { type: AreaType | ""; answers: Record<string, Answer> };

type Field = {
  key: string;
  label: string;
  options?: string[];
  kind?: "multi" | "count" | "decimal" | "textarea";
  required?: boolean;
  when?: [key: string, value: string];
  compact?: boolean;
  inlineWith?: string;
  placeholder?: string;
  minimum?: number;
};
type Group = { id: string; title: string; fields: Field[] };

export const WORK_TYPES = ["Silicone only", "Grout only", "Both"];
export const OTHER_QUOTE_LOCATIONS = ["Kitchen", "Bathtub", "Vanity / Basin", "Laundry / Other tiled area"];
const YES_NO = ["Yes", "No"];
const JOINTS = ["Inside", "Outside", "Both (Inside & Outside)", "No"];
const TILE_ACTIONS = ["Repair", "Replace"];
const DURATIONS = ["Less than 1 month", "1–6 months", "6–12 months", "More than 1 year", "Not sure"];

function tileFields(walls: boolean): Field[] {
  return (["cracked", "loose"] as const).flatMap(key => {
    const label = key === "cracked" ? "Cracked tiles" : "Loose / drummy / lifting tiles";
    const when: Field["when"] = [key, "Yes"];
    return [
      { key, label, options: YES_NO, required: true },
      ...(walls ? ["wall", "floor"] : ["floor"]).flatMap(surface => [
        { key: `${key}-${surface}`, label: `${label} · ${surface} quantity`, kind: "count" as const, required: true, minimum: 0, when },
        { key: `${key}-${surface}-action`, label: `${label} · ${surface} work`, options: TILE_ACTIONS, kind: "multi" as const, when, inlineWith: `${key}-${surface}` },
      ]),
    ];
  });
}

function leakFields(shower: boolean): Field[] {
  const when: Field["when"] = ["leaking", "Yes"];
  return [
    { key: "leaking", label: "Is there any Leaking?", options: YES_NO, required: true },
    { key: "leakLocation", label: "Where?", placeholder: shower ? "e.g. Shower wall, floor, corner, niche" : "e.g. Floor, corners, drain, door", required: true, when },
    { key: "leakDuration", label: "For how long?", options: DURATIONS, required: true, when },
    { key: "leakReport", label: "Leak detection report?", options: YES_NO, required: true, when },
    ...(shower ? [
      { key: "leakLoose", label: "Loose / drummy / lifting tiles?", options: YES_NO, required: true, when },
      { key: "leakCracked", label: "Cracked tiles?", options: YES_NO, required: true, when },
      { key: "leakDetails", label: "Leak details", placeholder: "Leak area, water marks, previous repairs", kind: "textarea" as const, required: true, when },
    ] : []),
  ];
}

const work: Field = { key: "work", label: "Work required", options: WORK_TYPES, required: true };
const bathroom: Group[] = [
  { id: "walls", title: "2. Number of Tiled Walls", fields: [
    { key: "walls", label: "Number of tiled walls", kind: "count", placeholder: "Enter number", required: true },
  ] },
  { id: "wall-height", title: "3. Wall Height", fields: [
    { key: "wallHeight", label: "Wall height", options: ["Up to shower screen height", "To ceiling", "Above shower height but not to ceiling"], required: true },
  ] },
  { id: "shower", title: "4. Select Shower Type", fields: [
    { key: "showerType", label: "Shower type", options: ["Single Shower", "Extended Shower", "Double Shower"], required: true },
  ] },
  { id: "shower-work", title: "5. SELECT WORK REQUIRED", fields: [
    work,
    { key: "scope", label: "Area of work", options: ["Walls & Floor", "Walls Only", "Floor Only"], required: true },
    { key: "selective", label: "Selective work (1, 2, 3 tiles height etc.)", options: YES_NO, required: true },
    { key: "selectiveDetails", label: "Give details of selective work", placeholder: "e.g. 2 tiles height on shower walls", required: true, when: ["selective", "Yes"] },
  ] },
  { id: "joints", title: "6. Silicone Joints (Frameless Shower Screen)", fields: [
    { key: "vertical", label: "Vertical joints", options: JOINTS, required: true },
    { key: "horizontal", label: "Horizontal joints", options: JOINTS, required: true },
  ] },
  { id: "shower-tiles", title: "7. Tile Condition", fields: tileFields(true) },
  { id: "shower-leak", title: "8. Leaking", fields: leakFields(true) },
];

const groups: Record<AreaType, Group[]> = {
  Ensuite: bathroom,
  "Main Bathroom": bathroom,
  Balcony: [
    { id: "balcony-location", title: "1. Balcony Location", fields: [
      { key: "level", label: "Balcony location", options: ["Ground Floor", "1st Floor", "2nd Floor", "Other"], required: true },
    ] },
    { id: "balcony-size", title: "2. Balcony Size", fields: [
      { key: "length", label: "Length (m)", kind: "decimal", required: true, compact: true },
      { key: "width", label: "Width (m)", kind: "decimal", required: true, compact: true },
    ] },
    { id: "balcony-leak", title: "3. Leaking", fields: leakFields(false) },
    { id: "balcony-tiles", title: "4. Tile Condition", fields: [
      { key: "loose", label: "Loose / drummy / lifting tiles?", options: YES_NO, required: true },
      { key: "cracked", label: "Cracked tiles?", options: YES_NO, required: true },
      { key: "details", label: "Additional details", placeholder: "Describe cracked, loose or drummy tiles", kind: "textarea" },
    ] },
  ],
  "Bathroom Floor": [
    { id: "floor-work", title: "1. SELECT WORK REQUIRED – Bathroom Floor", fields: [{ ...work, label: "Area of Work – Bathroom Floor" }] },
    { id: "floor-tiles", title: "2. Tile Condition", fields: tileFields(false) },
    { id: "floor-details", title: "3. Bathroom Floor – Give Details", fields: [{ key: "details", label: "Give Details", placeholder: "Describe floor size, tiles, joints and work required", kind: "textarea", required: true }] },
  ],
  Others: [{ id: "other-details", title: "Other Areas – Give Details", fields: [
    { key: "locations", label: "Other areas", options: OTHER_QUOTE_LOCATIONS, kind: "multi", required: true },
    { key: "details", label: "Describe the area and work required", kind: "textarea", required: true },
  ] }],
};

export function smartQuoteGroups(type: SmartQuoteArea["type"]) {
  return type ? groups[type] : [];
}
export const smartFieldVisible = (field: Field, answers: SmartQuoteArea["answers"]) =>
  !field.when || answers[field.when[0]] === field.when[1];

export function cleanSmartAreas(value: unknown, { preserveStoredAnswers = false } = {}): SmartQuoteArea[] {
  if (!Array.isArray(value)) return [];
  return value.map(area => {
    const type = SMART_QUOTE_AREAS.find(type => type === area?.type) || "";
    const answers: SmartQuoteArea["answers"] = {};
    const input = area?.answers || {};
    for (const { fields } of smartQuoteGroups(type)) {
      for (const field of fields) {
        if (!smartFieldVisible(field, answers)) continue;
        let raw = input[field.key] ?? (field.minimum === 0 ? "0" : undefined);
        if (field.key === "wallHeight" && Array.isArray(raw)) {
          const heights = field.options!.filter(option => raw.includes(option));
          if (preserveStoredAnswers) {
            answers[field.key] = heights;
            continue;
          }
          raw = heights[0];
        }
        if (field.kind === "multi") {
          if (Array.isArray(raw)) answers[field.key] = field.options!.filter(option => raw.includes(option));
        } else if (typeof raw === "string") {
          const text = raw.trim().slice(0, 1000);
          if (field.options && !field.options.includes(text)) continue;
          if (field.kind === "count" && !/^\d{1,4}$/.test(text)) continue;
          if (field.kind === "decimal" && !/^\d{1,4}(?:\.\d{1,4})?$/.test(text)) continue;
          if (text) answers[field.key] = text;
        }
      }
    }
    if (!preserveStoredAnswers && answers.selective === "Yes") delete answers.scope;
    return { type, answers };
  });
}

export function smartQuoteErrors(areas: SmartQuoteArea[]) {
  const errors: Record<string, string> = {};
  if (!areas.length) errors["smart-0-type"] = "Choose an area.";
  areas.forEach(({ type, answers }, index) => {
    const prefix = `smart-${index}-`;
    if (!type) errors[prefix + "type"] = "Choose an area.";
    for (const { fields } of smartQuoteGroups(type)) {
      for (const field of fields) {
        if (!field.required || !smartFieldVisible(field, answers)) continue;
        if (field.key === "scope" && answers.selective === "Yes") continue;
        const value = answers[field.key];
        if (field.kind === "count" || field.kind === "decimal") {
          const minimum = field.minimum ?? (field.kind === "count" ? 1 : 0.1);
          if (typeof value !== "string" || !value.trim() || !(Number(value) >= minimum)) errors[prefix + field.key] = "Enter a valid measurement or count.";
        } else if (!value?.length) errors[prefix + field.key] = "Complete this field.";
      }
    }
    if (type !== "Balcony") {
      for (const condition of ["cracked", "loose"]) {
        if (answers[condition] !== "Yes") continue;
        const surfaces = type === "Bathroom Floor" ? ["floor"] : ["wall", "floor"];
        if (!surfaces.some(surface => Number(answers[`${condition}-${surface}`]) > 0)) {
          const firstQuantity = `${prefix}${condition}-${surfaces[0]}`;
          errors[firstQuantity] ??= "Enter at least one affected tile.";
        }
        for (const surface of surfaces) {
          const key = `${condition}-${surface}`;
          if (Number(answers[key]) > 0 && !answers[`${key}-action`]?.length) errors[`${prefix}${key}-action`] = "Choose repair or replace.";
        }
      }
    }
  });
  return errors;
}

export function parseSmartQuoteAreas(value: unknown, options?: Parameters<typeof cleanSmartAreas>[1]) {
  if (typeof value !== "string") return [];
  try {
    return cleanSmartAreas(JSON.parse(value), options);
  } catch {
    return [];
  }
}

export function smartBalconySize(answers: SmartQuoteArea["answers"]) {
  const area = Number(answers.length) * Number(answers.width);
  return Number.isFinite(area) && area > 0 ? area.toFixed(2) : "";
}

export function smartAreaNotes({ type, answers }: SmartQuoteArea) {
  const rows = smartQuoteGroups(type).flatMap(({ fields }) => fields.flatMap(field => {
    if (!smartFieldVisible(field, answers)) return [];
    const value = answers[field.key];
    return value?.length ? [`${field.label}: ${Array.isArray(value) ? value.join(", ") : value}`] : [];
  }));
  const size = type === "Balcony" && smartBalconySize(answers);
  if (size) rows.push(`Total area: ${size} m²`);
  return [type, ...rows].filter(Boolean).join("\n");
}
export function describeSmartQuote(areas: SmartQuoteArea[], notes = "", customAnswers: JobChecklistAnswer[] = []) {
  const service = areas.map(({ type, answers }) => {
    const work = answers.work === "Both" ? "Grout and silicone" : answers.work;
    return [type, work].filter(Boolean).join(" ");
  }).join(", ");
  const custom = customAnswers.map(({ label, value }) => `${label}: ${Array.isArray(value) ? value.join(", ") : value}`);
  return {
    service,
    quoteChecklist: { [SMART_QUOTE_KEY]: JSON.stringify(areas), summaryNotes: notes },
    customAnswers,
    areas: areas.map(({ type }) => type).join(", "),
    leaking: areas.some(({ answers }) => answers.leaking === "Yes") ? "Yes"
      : areas.some(({ answers }) => answers.leaking === "No") ? "No" : "",
    damagedTiles: areas.flatMap(({ type, answers }) => [
      answers.cracked === "Yes" ? `${type}: cracked tiles` : "",
      answers.loose === "Yes" ? `${type}: loose / drummy / lifting tiles` : "",
    ].filter(Boolean)).join(", "),
    message: [...areas.map(smartAreaNotes), notes, custom.join("\n")].filter(Boolean).join("\n\n"),
  };
}
