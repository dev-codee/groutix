import { balconyAreaSquareMetres, type QuoteBalcony } from "./quoteBalconies";
import { readJobChecklistAnswers, validateJobChecklistAnswers, type JobChecklistAnswer, type JobChecklistSettings } from "./jobChecklistSettings";
import { describeSmartQuote, OTHER_QUOTE_LOCATIONS, parseSmartQuoteAreas, SMART_QUOTE_KEY, type SmartQuoteArea } from "./smartQuoteChecklist";

export type Checklist = {
  customAnswers: JobChecklistAnswer[];
  location: string; showerType: string; wallHeight: string; work: string; showerScope: string;
  wallCount: string; tileSize: string; mosaic: string; screen: string; siliconeJoints: string;
  wallTiles: string; floorTiles: string; tileAction: string; balconyArea: string;
  balconyTileSize: string; additional: string[]; notes: string;
  leakAreas: string[]; tileSizes: string[]; balconyTileSizes: string[];
  verticalJoints: string[]; horizontalJoints: string[]; tileActions: string[];
  leakNotes: string; includeBalcony: string; balconyLeakage: string;
  workDetails: string; summaryNotes: string; wallTileActions: string[]; floorTileActions: string[];
};
export const emptyChecklist: Checklist = { customAnswers: [], location: "", showerType: "", wallHeight: "", work: "", showerScope: "", wallCount: "", tileSize: "", mosaic: "", screen: "", siliconeJoints: "", wallTiles: "", floorTiles: "", tileAction: "", balconyArea: "", balconyTileSize: "", additional: [], notes: "", leakAreas: [], tileSizes: [], balconyTileSizes: [], verticalJoints: [], horizontalJoints: [], tileActions: [], leakNotes: "", includeBalcony: "", balconyLeakage: "", workDetails: "", summaryNotes: "", wallTileActions: [], floorTileActions: [] };

export type AdditionalShower = { checklist: Checklist; leaking: string };

export function parseAdditionalShowers(raw: string): AdditionalShower[] {
  if (!raw) return [];
  const entries: unknown = JSON.parse(raw);
  if (!Array.isArray(entries)) throw new Error("Invalid shower details");
  return entries.map((entry: unknown) => {
    if (!entry || typeof entry !== "object" || !("checklist" in entry) || !("leaking" in entry) || typeof entry.leaking !== "string") {
      throw new Error("Invalid shower details");
    }
    const checklist = normalizeJobChecklist(entry.checklist);
    checklist.balconyArea = balconyAreaSquareMetres(checklist.balconyArea) ?? checklist.balconyArea;
    return { checklist, leaking: entry.leaking };
  });
}

export function showerJointSides(selection: string | string[] | undefined) {
  const options = (Array.isArray(selection) ? selection.join(",") : selection ?? "")
    .toLowerCase().split(/[,+/&]|\band\b/).map(value => value.trim());
  return ["Inside", "Outside"].filter(side => options.includes("both") || options.includes(side.toLowerCase()));
}

export function normalizeJobChecklist(raw: unknown): Checklist {
  const answers = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  return Object.fromEntries(Object.entries(emptyChecklist).map(([key, fallback]) => {
    const value = answers[key];
    if (key === "customAnswers") return [key, readJobChecklistAnswers(value)];
    if (key === "verticalJoints" || key === "horizontalJoints") {
      return [key, showerJointSides(typeof value === "string" ? value : Array.isArray(value)
        ? value.filter((option): option is string => typeof option === "string") : undefined)];
    }
    if (Array.isArray(fallback)) {
      return [key, Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 30).map(item => item.slice(0, 120)) : []];
    }
    return [key, typeof value === "string" ? value.slice(0, 1000) : fallback];
  })) as Checklist;
}

export function includesJobBalcony(checklist: Checklist, additionalBalconies: QuoteBalcony[]) {
  return Boolean(checklist.includeBalcony === "Yes" || checklist.location === "Balcony" || checklist.balconyLeakage
    || checklist.balconyArea || checklist.balconyTileSize || checklist.balconyTileSizes.length || additionalBalconies.length);
}

function jobAreas(checklist: Checklist, leaking: string, additionalBalconies: QuoteBalcony[]) {
  const hasBalcony = includesJobBalcony(checklist, additionalBalconies);
  const hasShower = checklist.location !== "Balcony" && Boolean(checklist.location || leaking || checklist.leakAreas.length || checklist.showerScope || checklist.showerType);
  return { hasBalcony, balconyOnly: hasBalcony && !hasShower };
}

export function jobChecklistErrors(checklist: Checklist, leaking: string, additionalBalconies: QuoteBalcony[], additionalShowers: AdditionalShower[] = [], settings?: JobChecklistSettings) {
  return { ...checklistErrors(checklist, leaking, additionalBalconies, settings), ...additionalShowerErrors(additionalShowers, settings) };
}

export function hasSubmittedQuoteChecklist(lead: {
  quoteChecklist?: Record<string, string | string[]>;
  leaking?: string;
  additionalBalconies?: QuoteBalcony[];
  additionalShowers?: AdditionalShower[];
  checklistSubmittedAt?: string;
  checklist?: { submittedAt?: string };
}) {
  if (lead.checklistSubmittedAt || lead.checklist?.submittedAt) return true;
  if (!lead.quoteChecklist) return false;
  const checklist = normalizeJobChecklist(lead.quoteChecklist);
  if (checklist.location === "Balcony" && !checklist.balconyLeakage) {
    checklist.balconyLeakage = lead.leaking ?? "";
  }
  return Object.keys(jobChecklistErrors(checklist, lead.leaking ?? "", lead.additionalBalconies ?? [], lead.additionalShowers)).length === 0;
}

export function prefillSmartQuoteAreas(lead: {
  quoteChecklist?: Record<string, string | string[]>;
  leaking?: string;
  additionalBalconies?: QuoteBalcony[];
  additionalShowers?: AdditionalShower[];
}): SmartQuoteArea[] {
  const saved = parseSmartQuoteAreas(lead.quoteChecklist?.[SMART_QUOTE_KEY], { preserveStoredAnswers: true });
  if (saved.length) return saved;
  if (!lead.quoteChecklist) return [];

  const primary = normalizeJobChecklist(lead.quoteChecklist);
  const entries = [{ checklist: primary, leaking: lead.leaking ?? "" }, ...(lead.additionalShowers ?? [])];
  const areas: SmartQuoteArea[] = [];
  const balcony = (area: string, leaking: string, notes = "") => {
    const dimensions = /^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)$/i.exec(area);
    const details = [!dimensions && area ? `Previously supplied area: ${area} m²` : "", notes].filter(Boolean).join("\n");
    areas.push({ type: "Balcony", answers: {
      leaking, details, ...(dimensions ? { length: dimensions[1], width: dimensions[2] } : {}),
    } });
  };
  for (const { checklist, leaking } of entries) {
    const type = checklist.location === "Ensuite shower" ? "Ensuite" : checklist.location === "Main bathroom shower" ? "Main Bathroom" : "";
    if (type) {
      const showerTypes: Record<string, string> = { Single: "Single Shower", Extended: "Extended Shower", Double: "Double Shower" };
      const heights: Record<string, string> = { "To screen (~2.1 m)": "Up to shower screen height", "To ceiling": "To ceiling", "Above screen": "Above shower height but not to ceiling" };
      const scopes: Record<string, string> = { "Walls and floor": "Walls & Floor", "Walls only": "Walls Only", "Floor only": "Floor Only" };
      const joint = (sides: string[]) => sides.length === 2 ? "Both (Inside & Outside)" : sides[0] || "";
      areas.push({ type, answers: {
        walls: checklist.wallCount, showerType: showerTypes[checklist.showerType] || "",
        wallHeight: heights[checklist.wallHeight] ? [heights[checklist.wallHeight]] : [],
        work: checklist.work === "Grout and silicone" ? "Both" : checklist.work,
        scope: scopes[checklist.showerScope] || "", vertical: joint(checklist.verticalJoints),
        horizontal: joint(checklist.horizontalJoints), leaking, leakDetails: checklist.leakNotes,
      } });
    }
    if (includesJobBalcony(checklist, [])) {
      balcony(checklist.balconyArea, checklist.balconyLeakage || (checklist.location === "Balcony" ? leaking : ""), checklist.location === "Balcony" ? checklist.workDetails : "");
    }
    const otherAreas = checklist.additional.filter(area => !/^bathroom floor\b/i.test(area)).map(area => area === "Vanity" ? "Vanity / Basin" : area);
    if (otherAreas.length || (!type && checklist.location && checklist.location !== "Balcony")) {
      const locations = otherAreas.filter(area => OTHER_QUOTE_LOCATIONS.includes(area));
      const unmapped = otherAreas.filter(area => !OTHER_QUOTE_LOCATIONS.includes(area));
      areas.push({ type: "Others", answers: { locations, details: [!type && checklist.location !== "Balcony" ? checklist.location : "", unmapped.join(", "), checklist.notes].filter(Boolean).join("\n") } });
    }
    if (checklist.additional.some(area => /^bathroom floor\b/i.test(area))) {
      areas.push({ type: "Bathroom Floor", answers: { details: checklist.notes } });
    }
  }
  for (const item of lead.additionalBalconies ?? []) balcony(item.area, item.leakage, item.tileSizes.join(", "));
  return areas;
}

export function additionalShowerErrors(additionalShowers: AdditionalShower[], settings?: JobChecklistSettings) {
  const errors: Record<string, string> = {};
  additionalShowers.forEach((shower, index) => {
    for (const [field, message] of Object.entries(checklistErrors(shower.checklist, shower.leaking, [], settings))) {
      errors[`shower-${index + 1}-${field}`] = message;
    }
  });
  return errors;
}

function checklistErrors(checklist: Checklist, leaking: string, additionalBalconies: QuoteBalcony[], settings?: JobChecklistSettings) {
  const { hasBalcony, balconyOnly } = jobAreas(checklist, leaking, additionalBalconies);
  const errors: Record<string, string> = settings ? validateJobChecklistAnswers(checklist.customAnswers ?? [], settings).errors : {};
  if (!["Silicone only", "Grout only", "Grout and silicone"].includes(checklist.work)) errors.work = "Choose the work required";
  if (!balconyOnly) {
    if (leaking !== "Yes" && leaking !== "No") errors.leaking = "Choose yes or no";
    if ((!checklist.location || checklist.location === "Balcony") && !checklist.leakAreas.length) errors.location = "Choose the shower area";
    if (!checklist.showerScope) errors.showerScope = "Choose the area to work on";
  }
  if (hasBalcony) {
    if (checklist.balconyLeakage !== "Yes" && checklist.balconyLeakage !== "No") errors.balconyLeakage = "Choose yes or no";
    if (!balconyAreaSquareMetres(checklist.balconyArea)) errors.balconyArea = "Enter the area in square metres or dimensions such as 3 x 5";
  }
  additionalBalconies.forEach((balcony, index) => {
    if (!balcony.leakage) errors[`balcony-${index}-leakage`] = "Choose yes or no";
    if (!balconyAreaSquareMetres(balcony.area)) errors[`balcony-${index}-area`] = "Enter the area in square metres or dimensions such as 3 x 5";
  });
  return errors;
}

export function additionalAreaLabel(area: AdditionalShower, index: number) {
  const { balconyOnly } = jobAreas(area.checklist, area.leaking, []);
  return `Additional ${balconyOnly ? "balcony" : "shower"} ${index + 1}`;
}

export function jobChecklistText(answers: Record<string, string | string[]> | undefined, leaking = "", additionalBalconies: QuoteBalcony[] = [], additionalShowers: AdditionalShower[] = [], customAnswers: JobChecklistAnswer[] = []) {
  const smartAreas = parseSmartQuoteAreas(answers?.[SMART_QUOTE_KEY], { preserveStoredAnswers: true });
  if (smartAreas.length) {
    const message = describeSmartQuote(smartAreas, typeof answers?.summaryNotes === "string" ? answers.summaryNotes : "", customAnswers).message;
    return [message, checklistPhotoText(answers?.photoLabels)].filter(Boolean).join("\n\n");
  }
  const first = answers ? checklistText({ ...normalizeJobChecklist(answers), customAnswers }, leaking, additionalBalconies, answers.photoLabels ?? []) : "";
  return [first, ...additionalShowers.map((area, index) => {
    const checklist = normalizeJobChecklist(area.checklist);
    const job = describeJobChecklist(checklist, area.leaking, []);
    return `${additionalAreaLabel({ ...area, checklist }, index)}\n${checklistText({ ...job.quoteChecklist, customAnswers: checklist.customAnswers }, job.leaking)}`;
  })].filter(Boolean).join("\n\n");
}

function checklistPhotoText(photos?: string | string[]) {
  return photos?.length ? `Photos: ${Array.isArray(photos) ? photos.join(", ") : photos}` : "";
}

export function quoteCustomerMessage(lead: { message?: string; notes?: string; quoteChecklist?: Record<string, string | string[]> }, checklist: string) {
  const photoText = checklistPhotoText(lead.quoteChecklist?.photoLabels);
  const photoSuffix = photoText ? `\n\n${photoText}` : "";
  const answers = (photoSuffix && checklist.endsWith(photoSuffix) ? checklist.slice(0, -photoSuffix.length) : checklist).trim();
  const text = lead.message?.trim() || lead.notes?.trim() || "";
  for (const repeated of [checklist.trim(), answers]) {
    if (repeated && (text === repeated || text.startsWith(`${repeated}\n`))) return text.slice(repeated.length).trim();
  }
  return text;
}

function checklistText(checklist: Checklist, leaking: string, additionalBalconies: QuoteBalcony[] = [], photoLabels: string | string[] = []) {
  const rows: [string, string | string[]][] = [];
  if (checklist.location !== "Balcony") {
    rows.push(
      ["Shower leakage", leaking], ["Shower areas", [checklist.location, ...checklist.leakAreas].filter(Boolean)],
      ["Shower type", checklist.showerType], ["Wall height", checklist.wallHeight], ["Shower scope", checklist.showerScope],
      ["Tiled walls", checklist.wallCount], ["Tile size", checklist.tileSizes.length ? checklist.tileSizes : checklist.tileSize],
      ["Mosaic tiles", checklist.mosaic], ["Shower screen", checklist.screen],
      ["Vertical joints", checklist.verticalJoints], ["Horizontal joints", checklist.horizontalJoints], ["Silicone joints", checklist.siliconeJoints],
      ["Leakage notes", checklist.leakNotes],
    );
  }
  rows.push(
    ["Work required", checklist.work], ["Work details", checklist.workDetails],
    ["Damaged wall tiles", [checklist.wallTiles, ...checklist.wallTileActions].filter(Boolean)],
    ["Damaged floor tiles", [checklist.floorTiles, ...checklist.floorTileActions].filter(Boolean)],
    ["Tile work", checklist.tileActions.length ? checklist.tileActions : checklist.tileAction],
    ["Additional areas", checklist.additional], ["Additional area notes", checklist.notes],
    ["Balcony leakage", checklist.balconyLeakage || (checklist.location === "Balcony" ? leaking : "")],
    ["Balcony area", checklist.balconyArea && `${checklist.balconyArea} m²`],
    ["Balcony tile size", checklist.balconyTileSizes.length ? checklist.balconyTileSizes : checklist.balconyTileSize],
  );
  additionalBalconies.forEach((balcony, index) => rows.push([
    `Balcony ${index + 2}`, [`${balcony.area} m²`, `Leakage ${balcony.leakage}`, ...balcony.tileSizes],
  ]));
  rows.push(["Additional notes", checklist.summaryNotes], ["Photos", photoLabels]);
  for (const answer of checklist.customAnswers) if (answer.label) rows.push([answer.label, answer.value]);
  return rows.flatMap(([label, value]) => {
    const text = Array.isArray(value) ? value.join(", ") : value.trim();
    return text ? [`${label}: ${text}`] : [];
  }).join("\n");
}

export function describeJobChecklist(checklist: Checklist, leaking: string, additionalBalconies: QuoteBalcony[]) {
  const { customAnswers, ...standardAnswers } = checklist;
  const { hasBalcony, balconyOnly } = jobAreas(checklist, leaking, additionalBalconies);
  const location = balconyOnly ? "Balcony" : checklist.location || "Other shower";
  const damagedTiles = [
    [checklist.wallTiles && `${checklist.wallTiles} wall`, ...checklist.wallTileActions].filter(Boolean).join(" "),
    [checklist.floorTiles && `${checklist.floorTiles} floor`, ...checklist.floorTileActions].filter(Boolean).join(" "),
  ];
  return {
    message: [checklist.leakNotes, checklist.workDetails, checklist.notes, checklist.summaryNotes].map(note => note.trim()).filter(Boolean).join("\n"),
    areas: [location, hasBalcony && !balconyOnly ? "Balcony" : "", ...checklist.additional].filter(Boolean).join(", "),
    service: `${balconyOnly ? "Balcony" : "Shower"} ${checklist.work}`,
    damagedTiles: damagedTiles.filter(Boolean).join(", "),
    leaking: balconyOnly ? checklist.balconyLeakage : leaking,
    quoteChecklist: { ...standardAnswers, location: balconyOnly ? "Balcony" : checklist.location, balconyArea: balconyAreaSquareMetres(checklist.balconyArea) ?? "" },
    customAnswers,
  };
}
