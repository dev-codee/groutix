import { QUOTE_PHOTO_CATEGORIES } from "./quotePhotoCategories";
import { QUOTE_TILE_SIZES } from "./quoteBalconies";

export const JOB_CHECKLIST_COPY = {
  banner: "Complete Our Checklist and Receive Your Quote the Same Day!",
  emailedTitle: "Job Checklist",
  intro: "",
  areaTitle: "Additional area",
  areaHint: "For balcony-only work, fill in Work Required and select Include balcony in section 12.",
  addArea: "Add another shower or balcony",
  showerLeakage: "Shower Leakage",
  location: "Area",
  leakNotes: "Write Any Additional Information",
  showerType: "Shower Type (Select Shower Type)",
  wallHeight: "Wall Height",
  work: "Work Required",
  showerScope: "Shower areas",
  workDetails: "Additional work details",
  wallCount: "Number of Tiled Walls",
  wallCountInput: "Tiled walls",
  tileSize: "Select Tile Size",
  mosaic: "Mosaic Tiles",
  screen: "Shower Screen Type",
  siliconeJoints: "Silicone Joints (Frameless Shower Screen)",
  verticalJoints: "Vertical Joints",
  horizontalJoints: "Horizontal Joints",
  damagedTiles: "Number of Cracked / Loose / Drummy / Lifted Tiles",
  wallTiles: "Wall Tiles",
  floorTiles: "Floor Tiles",
  additional: "Additional Areas",
  alsoQuote: "Also quote",
  notes: "Write Any Additional Information",
  balcony: "Balcony",
  includeBalcony: "Include balcony",
  balconyLeakage: "Balcony Leakage",
  balconyArea: "Balcony Area (sq. m)",
  balconyTileSize: "Balcony Tile Size",
  photos: "Select Photo Category",
  photoCategory: "Category (optional photos)",
  summaryNotes: "Any Additional Notes",
  leakNotesPlaceholder: "e.g. Water pools outside the shower after use",
  workDetailsPlaceholder: "e.g. Replace silicone along the shower base",
  notesPlaceholder: "e.g. Reseal around the kitchen sink",
  balconyAreaPlaceholder: "3 x 5",
  summaryNotesPlaceholder: "e.g. Access instructions or preferred timing",
};

export const OPTIONAL_JOB_SECTIONS = [
  "showerType", "wallHeight", "wallCount", "tileSize", "mosaic", "screen", "siliconeJoints", "damagedTiles", "additional", "photos", "summaryNotes",
] as const;

export const JOB_CHOICE_LABELS: Record<string, string> = {
  Yes: "Yes", No: "No",
  "Ensuite shower": "En Suite", "Main bathroom shower": "Main Bathroom",
  "Inside shower": "Shower Area Inside", "Outside shower": "Outside Shower",
  Single: "(SS) Single", Double: "(DS) Double Shower", Extended: "Extended Shower",
  "To screen (~2.1 m)": "(SH) Up to shower screen height (approx. 2.1 m)",
  "To ceiling": "(TC) To ceiling", "Above screen": "Above shower height but not to ceiling",
  "Silicone only": "Silicone only", "Grout only": "Grout only", "Grout and silicone": "Both",
  "Walls and floor": "Entire shower (WF) – walls and floor", "Floor only": "(FO) Floor only", "Walls only": "(WO) Walls only",
  ...Object.fromEntries(QUOTE_TILE_SIZES.map(size => [size, size === "Extra large" ? "Extra Large" : size])),
  Frameless: "Frameless", "Semi-frameless": "Semi-frameless",
  Inside: "Inside", Outside: "Outside", Both: "Both", Repair: "Repair", Replace: "Replace",
  "Bathroom floor": "Bathroom floor outside shower",
};
export type JobChecklistCopy = typeof JOB_CHECKLIST_COPY;
export type JobChecklistSection = typeof OPTIONAL_JOB_SECTIONS[number];
export const JOB_QUESTION_TYPES = ["text", "textarea", "number", "single", "multiple"] as const;
export type JobChecklistQuestion = {
  id: string;
  label: string;
  type: typeof JOB_QUESTION_TYPES[number];
  options: string[];
  required: boolean;
};
export type JobChecklistSettings = {
  copy: JobChecklistCopy;
  optionLabels: Record<string, string>;
  hiddenSections: JobChecklistSection[];
  additionalAreas: string[];
  photoCategories: string[];
  questions: JobChecklistQuestion[];
};
export type JobChecklistAnswer = { id: string; label: string; value: string | string[] };
export const DEFAULT_JOB_CHECKLIST_SETTINGS: JobChecklistSettings = {
  copy: JOB_CHECKLIST_COPY, optionLabels: JOB_CHOICE_LABELS, hiddenSections: [],
  additionalAreas: ["Kitchen", "Vanity", "Bathtub", "Niche", "Bathroom floor"],
  photoCategories: [...QUOTE_PHOTO_CATEGORIES], questions: [],
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function list(value: unknown, limit = 30) {
  return Array.isArray(value) ? [...new Set(value.map(entry => clean(entry, 120)).filter(Boolean))].slice(0, limit) : [];
}

export function sanitizeJobChecklistSettings(value: unknown): JobChecklistSettings {
  const source = record(value);
  const copy = record(source.copy);
  const options = record(source.optionLabels);
  const seen = new Set<string>();
  const questions = (Array.isArray(source.questions) ? source.questions.slice(0, 50) : []).flatMap((value): JobChecklistQuestion[] => {
    const item = record(value);
    const id = clean(item.id, 64);
    const label = clean(item.label, 160);
    const type = JOB_QUESTION_TYPES.find(type => item.type === type);
    const options = list(item.options);
    if (!/^[a-zA-Z0-9_-]+$/.test(id) || seen.has(id) || !label || !type) return [];
    if ((type === "single" || type === "multiple") && !options.length) return [];
    seen.add(id);
    return [{ id, label, type, options, required: item.required === true }];
  });
  return {
    copy: Object.fromEntries(Object.entries(JOB_CHECKLIST_COPY).map(([key, fallback]) => [key, clean(copy[key], 400) || fallback])) as JobChecklistCopy,
    optionLabels: Object.fromEntries(Object.entries(JOB_CHOICE_LABELS).map(([key, fallback]) => [key, clean(options[key], 120) || fallback])),
    hiddenSections: OPTIONAL_JOB_SECTIONS.filter(section => Array.isArray(source.hiddenSections) && source.hiddenSections.includes(section)),
    additionalAreas: Array.isArray(source.additionalAreas) ? list(source.additionalAreas) : DEFAULT_JOB_CHECKLIST_SETTINGS.additionalAreas,
    photoCategories: Array.isArray(source.photoCategories) ? list(source.photoCategories) : DEFAULT_JOB_CHECKLIST_SETTINGS.photoCategories,
    questions,
  };
}

export function readJobChecklistAnswers(raw: unknown): JobChecklistAnswer[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 50).flatMap((entry): JobChecklistAnswer[] => {
    const item = record(entry);
    const id = clean(item.id, 64);
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) return [];
    const value = Array.isArray(item.value) ? list(item.value) : clean(item.value, 1000);
    return [{ id, label: clean(item.label, 160), value }];
  });
}

export function parseJobChecklistAnswers(raw: string) {
  return raw ? readJobChecklistAnswers(JSON.parse(raw)) : [];
}

export function validateJobChecklistAnswers(answers: JobChecklistAnswer[], settings: JobChecklistSettings) {
  const values = new Map(answers.map(answer => [answer.id, answer.value]));
  const saved: JobChecklistAnswer[] = [];
  const errors: Record<string, string> = {};
  for (const question of settings.questions) {
    const input = values.get(question.id);
    const value = question.type === "multiple"
      ? Array.isArray(input) ? input.filter(option => question.options.includes(option)) : []
      : typeof input === "string" && (
        question.type === "single" ? question.options.includes(input)
          : question.type !== "number" || !!input.trim() && Number.isFinite(Number(input))
      ) ? input.trim() : "";
    if (value.length) saved.push({ id: question.id, label: question.label, value });
    else if (question.required) errors[`custom-${question.id}`] = "Please answer this question";
  }
  return { answers: saved, errors };
}
