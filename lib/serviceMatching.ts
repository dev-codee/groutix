import { SERVICE_TEMPLATES, uniqueTemplateForCode, type ServiceTemplate } from "@/lib/serviceTemplates";
import type { QuoteBalcony } from "@/lib/quoteBalconies";
import { checklistToQuoteItems, isChecklistAreaItem, type ChecklistDoc } from "@/lib/checklist";
import { additionalAreaLabel, describeJobChecklist, showerJointSides, type AdditionalShower } from "@/lib/quoteJobChecklist";
import { parseSmartQuoteAreas, SMART_QUOTE_KEY, smartBalconySize, type SmartQuoteArea } from "@/lib/smartQuoteChecklist";
import { flexiGroutCatalog } from "@/lib/flexiGrout";
import type { LeadBrand } from "@/lib/leadBrand";

export interface MatchedQuoteItem {
  templateNo: string;
  code: string;
  service: string;
  scope: string;
  price: number;
  qty: number;
  matchedFrom?: string;
}

export type TemplateCategory =
  | "All"
  | "Ensuite"
  | "Main Bathroom"
  | "Guest Bathroom"
  | "Balcony"
  | "Tile & Grout Repairs"
  | "Silicone & Caulking"
  | "Sealers & Treatments"
  | "Screens & Upgrades";

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  "All",
  "Ensuite",
  "Main Bathroom",
  "Balcony",
  "Guest Bathroom",
  "Tile & Grout Repairs",
  "Silicone & Caulking",
  "Sealers & Treatments",
  "Screens & Upgrades",
];

export function getTemplateCategory(template: ServiceTemplate): TemplateCategory {
  const code = (template.code || "").toUpperCase();
  const title = (template.service || "").toUpperCase();

  if (code.startsWith("EN-") || title.startsWith("ENSUITE")) return "Ensuite";
  if (
    code.startsWith("MB-") ||
    code.startsWith("MB ") ||
    code.includes("MB") ||
    title.startsWith("MAIN BATHROOM") ||
    title.includes("MAIN BATHROOM")
  ) {
    return "Main Bathroom";
  }
  if (title.includes("GUEST BATHROOM") || code === "GUYS") return "Guest Bathroom";
  if (
    code.includes("BALCONY") ||
    title.includes("BALCONY") ||
    code === "PRESSURE WASH" ||
    code === "NOTE"
  ) {
    return "Balcony";
  }
  if (code.startsWith("CT -") || code === "TILE REPAIR" || title.includes("CRACKED TILE")) return "Tile & Grout Repairs";
  if (
    code.startsWith("C-") ||
    code === "PP" ||
    title.includes("CAULKING") ||
    title.includes("PENETRATION")
  ) {
    return "Silicone & Caulking";
  }
  if (
    code.startsWith("MT -") ||
    code.startsWith("S -") ||
    code.includes("SEALER") ||
    title.includes("MOULD") ||
    title.includes("SEALER")
  ) {
    return "Sealers & Treatments";
  }
  if (
    code.includes("SCREEN") ||
    code.includes("UPGRADE") ||
    title.includes("SHOWER SCREEN") ||
    title.includes("UPGRADE")
  ) {
    return "Screens & Upgrades";
  }

  return "Main Bathroom";
}

/**
 * Split and clean compound service strings (e.g. "Balcony Leak Repair, Shower Cubicle Regrouting")
 */
export function parseCustomerServices(serviceStr?: string): string[] {
  if (!serviceStr || !serviceStr.trim()) return [];

  // A catalog title can contain punctuation; preserve it as one request.
  const requested = serviceStr.trim().toUpperCase();
  if (SERVICE_TEMPLATES.some((t) => t.code === requested || t.service.toUpperCase() === requested)) {
    return [serviceStr.trim()];
  }

  // Split by comma, semicolon, bullet, pipe, or a spaced plus sign.
  const rawParts = serviceStr
    .split(/[,;\n•|]+|\s+\+\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== "other" && s.toLowerCase() !== "none");

  // Deduplicate case-insensitively
  const seen = new Set<string>();
  const results: string[] = [];

  for (const part of rawParts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(part);
    }
  }

  return results;
}

/**
 * Find the most appropriate standard Groutix template for a specific service requirement.
 */
export function findBestTemplateForService(
  serviceName: string,
  areaHint?: string
): ServiceTemplate | null {
  const requested = String(serviceName || "").trim().toUpperCase();
  if (SERVICE_TEMPLATES.some(template => template.code === requested)) return uniqueTemplateForCode(requested);
  const titles = SERVICE_TEMPLATES.filter((template) => template.service.toUpperCase() === requested);
  if (titles.length === 1) return titles[0];
  if (titles.length > 1 && new Set(titles.map(template => template.code)).size === 1) return null;

  const normSvc = (serviceName || "").toLowerCase();
  const normArea = (areaHint || "").toLowerCase();

  // 1. Balcony Services
  if (normSvc.includes("balcony")) {
    if (normSvc.includes("pressure") || normSvc.includes("wash")) {
      const t = SERVICE_TEMPLATES.find((x) => x.code === "PRESSURE WASH");
      if (t) return t;
    }
    // Standard Balcony Epoxy Regrouting
    const t = SERVICE_TEMPLATES.find((x) => x.code === "BALCONY");
    if (t) return t;
  }

  // 2. Cracked Tile Repair
  if (
    normSvc.includes("cracked") ||
    normSvc.includes("tile repair") ||
    normSvc.includes("loose tile") ||
    normSvc.includes("drummy") ||
    normSvc.includes("adhesive injection")
  ) {
    const code = /loose|drummy|injection/.test(normSvc) ? "TILE REPAIR" : "CT - GROUTIX TO SUPPLY & INSTALL";
    const t = uniqueTemplateForCode(code);
    if (t) return t;
  }

  // 3. Silicone / Caulking Replacement
  const regrouting = normSvc.includes("grout") || normSvc.includes("leak");
  if (!regrouting && (normSvc.includes("silicone") || normSvc.includes("caulk") || normSvc.includes("reseal"))) {
    // These catalog items cover screen joints only, not general silicone work.
    if (!normSvc.includes("screen")) return null;
    const direction = normSvc.includes("horizontal") ? "H" : "V";
    const side = normSvc.includes("outside") || normSvc.includes("external") ? "O" : "I";
    return SERVICE_TEMPLATES.find((x) => x.code === `C-${direction}-${side}`) || null;
  }

  // 4. Mould Treatment
  if (!regrouting && (normSvc.includes("mould") || normSvc.includes("mold"))) {
    const t = SERVICE_TEMPLATES.find((x) => x.code === "MT - MOULD TREATMENT");
    if (t) return t;
  }

  // 5. Grout Sealer
  if (normSvc.includes("sealer") || normSvc.includes("penetrating")) {
    const t = SERVICE_TEMPLATES.find((x) => x.code === "S - SEALANT");
    if (t) return t;
  }

  // 6. Shower Screen Replacement
  if (
    normSvc.includes("screen replacement") ||
    normSvc.includes("screen install") ||
    (normSvc.includes("shower screen") && !regrouting && !normSvc.includes("height"))
  ) {
    const t = SERVICE_TEMPLATES.find((x) => x.code === "SCREEN REPLECEMENT");
    if (t) return t;
  }

  // 7. Shower Regrouting / Leaking Shower Repair / Shower Base Repair
  if (
    normSvc.includes("shower") ||
    normSvc.includes("regrout") ||
    normSvc.includes("leak") ||
    normSvc.includes("grout")
  ) {
    // An explicit room in the service takes priority over the lead's area list.
    const areaText = /ensuite|guest|main bath/.test(normSvc) ? normSvc : normArea;
    const isEnsuite = areaText.includes("ensuite");
    const isGuest = areaText.includes("guest");
    const hasWalls = /\bwalls?\b/.test(normSvc);
    const isFloorOnly = normSvc.includes("floor only") || normSvc.includes("base only") ||
      (!hasWalls && /\b(floor|base)\b/.test(normSvc));

    if (isGuest) {
      const t = SERVICE_TEMPLATES.find((x) => x.code === "GUYS");
      if (t) return t;
    }

    const room = isEnsuite ? "EN" : "MB";
    const shower = normSvc.includes("double") ? "DS" : "SS";
    const grout = normSvc.includes("polymer") || normSvc.includes("standard grout") ? "PG" : "EG";
    const extent = normSvc.includes("ceiling") ? "TC" : "SH";
    const surface = isFloorOnly ? "FO"
      : normSvc.includes("walls only") || normSvc.includes("wall only") ? "WO"
      : /\bpan\b/.test(normSvc) ? "WP"
      : /\bbath\b/.test(normSvc) ? "WB" : "WF";
    const code = surface === "FO" ? `${room}-${shower}-FO-${grout}` : `${room}-${shower}-${surface}-${extent}-${grout}`;
    const specified = uniqueTemplateForCode(code);
    if (specified) return specified;
    if (SERVICE_TEMPLATES.some(template => template.code === code)) return null;

    // Never replace an unavailable specified variant with a different scope.
    if (shower === "DS" || grout === "PG" || extent === "TC" || surface === "WO" || surface === "WP" || surface === "WB") return null;

    if (isEnsuite) {
      if (isFloorOnly) {
        const t = SERVICE_TEMPLATES.find((x) => x.code === "EN-SS-FO-EG");
        if (t) return t;
      }
      // Ensuite Single Shower Walls & Floor Epoxy
      const t = SERVICE_TEMPLATES.find((x) => x.code === "EN-SS-WF-SH-EG");
      if (t) return t;
    }

    // Default to Main Bathroom Single Shower Walls & Floor Epoxy / Standard
    if (isFloorOnly) {
      const t = SERVICE_TEMPLATES.find((x) => x.code === "MB-SS-FO-EG");
      if (t) return t;
    }

    // Match stable item codes; catalog row numbers can change.
    const t = uniqueTemplateForCode("MB-SS-WF-SH-EG");
    if (t) return t;
  }

  // 8. Fallback: Search the catalog by keyword scoring
  const terms = normSvc.split(/\s+/).filter((w) => w.length > 2);
  let bestTemplate: ServiceTemplate | null = null;
  let bestScore = 0;

  for (const t of SERVICE_TEMPLATES) {
    if (!uniqueTemplateForCode(t.code)) continue;
    let score = 0;
    const tTitle = t.service.toLowerCase();
    const tCode = t.code.toLowerCase();
    const tScope = t.scope.toLowerCase();

    for (const term of terms) {
      if (tTitle.includes(term)) score += 3;
      if (tCode.includes(term)) score += 2;
      if (tScope.includes(term)) score += 1;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTemplate = t;
    }
  }

  return bestScore >= 2 ? bestTemplate : null;
}

/**
 * Generate intelligent initial quote items for a lead based on customer choices
 */
function isGroutOnlyTemplate(template: ServiceTemplate) {
  return /\b(?:regrouting|grouting|grout) only\b/i.test(template.service) && !/silicone|resealing/i.test(template.scope);
}

function groutOnlyTemplate(template: ServiceTemplate | null): ServiceTemplate | null {
  if (!template) return null;
  const sections = /^GROUTING WORK[ \t]*\r?\n([\s\S]*?)^SILICONE WORK[ \t]*\r?\n[\s\S]*?(^COMPLETION \/ OTHER[\s\S]*$)/m.exec(template.scope);
  if (!sections) return isGroutOnlyTemplate(template) ? template : null;
  return {
    ...template,
    no: "",
    service: template.service.replace(/regrouting\s*&\s*resealing(?:\s+works)?/i, "REGROUTING ONLY"),
    scope: ["GROUTING WORK", sections[1].trim(), sections[2].trim()].join("\n"),
    price: 0,
  };
}

function jobShowerTemplate(answer: (key: string) => string, findByCode: (code: string) => ServiceTemplate | null): ServiceTemplate | null {
  const room = answer("location") === "Ensuite shower" ? "EN" : answer("location") === "Main bathroom shower" ? "MB" : "";
  const size = answer("showerType") === "Single" ? "SS" : answer("showerType") === "Double" ? "DS" : "";
  const scope = answer("showerScope");
  if (!room) return null;
  if (scope === "Floor only") {
    if (size) return findByCode(`${room}-${size}-FO-EG`);
    if (answer("showerType")) return null;
    const single = findByCode(`${room}-SS-FO-EG`);
    const double = findByCode(`${room}-DS-FO-EG`);
    return single && double && single.scope === double.scope && single.price === double.price ? single : null;
  }
  if (!size) return null;
  const surface = scope === "Walls and floor" ? "WF" : scope === "Walls only" ? "WO" : "";
  const height = answer("wallHeight") === "To ceiling" ? "TC" : answer("wallHeight") === "To screen (~2.1 m)" ? "SH" : "";
  return surface && height ? findByCode(`${room}-${size}-${surface}-${height}-EG`) : null;
}

type JobMatchingInput = {
  service?: string;
  enquiry?: string;
  message?: string;
  notes?: string;
  areas?: string;
  damagedTiles?: string;
  leaking?: string;
  quoteChecklist?: Record<string, string | string[]>;
  additionalBalconies?: QuoteBalcony[];
};

type QuoteMatchingInput = JobMatchingInput & {
  leadBrand?: LeadBrand;
  checklist?: ChecklistDoc;
  checklistSubmittedAt?: string;
  additionalShowers?: AdditionalShower[];
};

export function getMatchedQuoteItemsForLead(lead: QuoteMatchingInput, templates: ServiceTemplate[] = SERVICE_TEMPLATES): MatchedQuoteItem[] {
  return getQuoteMatchesForLead(lead, templates).items;
}

function findAreaTemplate(area: string, templates: ServiceTemplate[]) {
  const normalize = (label: string) => label.toUpperCase().replace(/\b(?:ADDITIONAL WORK|OUTSIDE (?:THE )?SHOWER)\s*$/, "").replace(/[^A-Z0-9]/g, "");
  const name = normalize(area);
  if (!name) return null;
  const matches = templates.filter(template => template.code && (
    normalize(template.service) === name ||
    (name !== "BALCONY" && normalize(template.code) === name)
  ));
  return matches.length === 1 ? matches[0] : null;
}

export function getQuoteMatchesForLead(lead: QuoteMatchingInput, templates: ServiceTemplate[] = SERVICE_TEMPLATES) {
  if (lead.leadBrand === "groutncaulk") templates = flexiGroutCatalog(templates);
  const detailed = lead.checklist;
  const newerJobChecklist = lead.quoteChecklist && detailed?.submittedAt && lead.checklistSubmittedAt
    && lead.checklistSubmittedAt > detailed.submittedAt;
  const detailedItems = detailed?.answers && !newerJobChecklist ? checklistToQuoteItems(detailed.answers, lead) : [];
  const smartAreas = parseSmartQuoteAreas(lead.quoteChecklist?.[SMART_QUOTE_KEY], { preserveStoredAnswers: true });
  if (smartAreas.length && !detailedItems.length) {
    return { items: smartAreas.flatMap(area => matchSmartArea(area, templates)), unmatched: [] };
  }
  const primaryItems = detailedItems.length ? detailedItems.map(item => {
    if (!item.code && isChecklistAreaItem(item)) {
      const template = findAreaTemplate(item.service, templates);
      if (template) return {
        ...item, templateNo: template.no, code: template.code, service: template.service,
        scope: [template.scope, item.scope].filter(Boolean).join("\n"), price: template.price,
      };
    }
    const template = templates.find(row => row.no === item.templateNo && row.code === item.code);
    if (!template) return item;
    const original = SERVICE_TEMPLATES.find(row => row.no === item.templateNo && row.code === item.code);
    const scope = original && item.scope.startsWith(original.scope)
      ? template.scope + item.scope.slice(original.scope.length) : item.scope;
    return { ...item, service: template.service, scope, price: template.price };
  }) : matchJobItems(lead, templates);
  const additionalItems = (lead.additionalShowers ?? []).flatMap((entry, index) => {
    const { checklist, leaking } = entry;
    const job = describeJobChecklist(checklist, leaking, []);
    const balconyOnly = job.quoteChecklist.location === "Balcony";
    const area = [additionalAreaLabel(entry, index), !balconyOnly && checklist.location].filter(Boolean).join(" · ");
    const balconyDetails = balconyOnly ? [
      checklist.balconyArea && `${checklist.balconyArea} m²`,
      job.leaking && `Leaking: ${job.leaking}`,
      (checklist.balconyTileSizes.join(", ") || checklist.balconyTileSize) && `Tile sizes: ${checklist.balconyTileSizes.join(", ") || checklist.balconyTileSize}`,
    ].filter(Boolean).join(" · ") : "";
    return matchJobItems(job, templates).map(item => ({
      ...item,
      scope: [area, balconyDetails, item.scope].filter(Boolean).join("\n"),
    }));
  });
  const availableCodes = new Set(templates.map(template => template.code.trim().toUpperCase()).filter(Boolean));
  const items: MatchedQuoteItem[] = [];
  const unmatched: string[] = [];
  for (const item of [...primaryItems, ...additionalItems]) {
    if (availableCodes.has(item.code.trim().toUpperCase())) items.push(item);
    else if (!item.code && isChecklistAreaItem(item)) items.push({ ...item, scope: "" });
    else unmatched.push(item.service);
  }
  return { items, unmatched: [...new Set(unmatched)] };
}

function matchSmartArea(area: SmartQuoteArea, templates: ServiceTemplate[]): MatchedQuoteItem[] {
  const { type, answers } = area;
  if (!type) return [];
  const fromTemplate = (template: ServiceTemplate | null, service: string, scope = "", qty = 1): MatchedQuoteItem => ({
    templateNo: template?.no ?? "",
    code: template?.code ?? "",
    service: template?.service ?? service,
    scope: template ? [template.scope, scope].filter(Boolean).join("\n") : "",
    price: template?.price ?? 0,
    qty,
    matchedFrom: "Customer checklist",
  });
  if (type === "Others") {
    const locations = Array.isArray(answers.locations) ? answers.locations.join(", ") : "";
    return [fromTemplate(null, locations || "Other area")];
  }
  let items: MatchedQuoteItem[];
  if (type === "Bathroom Floor") {
    const name = `${type} — ${answers.work}`;
    items = [fromTemplate(findAreaTemplate(name, templates), name, String(answers.details || ""))];
  } else if (type === "Balcony") {
    const size = smartBalconySize(answers);
    const scope = [answers.level, size && `${size} m²`, answers.details].filter(Boolean).join(" · ");
    const matched = matchJobItems({ quoteChecklist: { location: "Balcony", work: "Grout and silicone" } }, templates).find(item => item.code);
    items = matched ? [{ ...matched, scope: [matched.scope, scope].filter(Boolean).join("\n") }]
      : [fromTemplate(null, type)];
  } else {
    const selective = answers.selective === "Yes";
    const height = Array.isArray(answers.wallHeight)
      ? (answers.wallHeight.length === 1 ? answers.wallHeight[0] : "")
      : answers.wallHeight || "";
    const wallHeight = height === "Up to shower screen height" ? "To screen (~2.1 m)" : height;
    const work = answers.work === "Both" ? "Grout and silicone" : String(answers.work || "");
    const scope = answers.scope === "Walls & Floor" ? "Walls and floor" : answers.scope === "Walls Only" ? "Walls only" : "Floor only";
    const location = type === "Ensuite" ? "Ensuite shower" : "Main bathroom shower";
    const showerType = String(answers.showerType || "").replace(/ Shower$/, "");
    const joints = (key: string) => answers[key] === "Both (Inside & Outside)" ? ["Inside", "Outside"] : String(answers[key] || "");
    const isJoint = (item: MatchedQuoteItem) => /^C-[VH]-[IO]$/.test(item.code);
    const suggestions = matchJobItems({ quoteChecklist: {
      location, showerType, work, wallHeight, showerScope: selective ? "" : scope,
      ...(work !== "Grout only" ? { verticalJoints: joints("vertical"), horizontalJoints: joints("horizontal") } : {}),
    } }, templates).map(item => {
      if (isJoint(item)) return { ...item, scope: [type, item.scope].filter(Boolean).join("\n") };
      return item.code ? item : { ...item, scope: "" };
    });
    // A full shower template would overstate selective work. Explicit joints
    // still have their own catalogue items.
    items = selective
      ? [fromTemplate(null, `${type} — Selective ${work.toLowerCase()}`), ...suggestions.filter(isJoint)]
      : suggestions;
  }
  if (type !== "Balcony") {
    for (const condition of ["cracked", "loose"]) {
      if (answers[condition] !== "Yes") continue;
      for (const surface of ["wall", "floor"]) {
        const field = `${condition}-${surface}`;
        const qty = Number(answers[field]);
        if (!(qty > 0)) continue;
        const actions = answers[`${field}-action`];
        const code = actions?.length === 1 ? actions[0] === "Repair" ? "TILE REPAIR" : "CT - GROUTIX TO SUPPLY & INSTALL" : "";
        const candidates = code ? templates.filter(item => item.code === code) : [];
        const detail = `${type} · ${qty} ${condition} ${surface} tile(s)${actions?.length ? ` · ${Array.isArray(actions) ? actions.join(" / ") : actions}` : ""}`;
        items.push(fromTemplate(candidates.length === 1 ? candidates[0] : null, `${type} — tile work`, detail, qty));
      }
    }
  }
  return items;
}

function matchJobItems(lead: JobMatchingInput, templates: ServiceTemplate[]): MatchedQuoteItem[] {
  const byCode = (code: string) => {
    const standard = uniqueTemplateForCode(code);
    if (standard) return templates.find(row => row.no === standard.no && row.code === standard.code) || null;
    const matches = templates.filter(template => template.code === code);
    return matches.length === 1 ? matches[0] : null;
  };
  const byGroutOnlyCode = (code: string) => {
    const matches = templates.filter(template => template.code === code && template.scope && isGroutOnlyTemplate(template));
    if (matches.length > 1) return null;
    return matches[0] || groutOnlyTemplate(byCode(code));
  };
  const checklist = lead.quoteChecklist;
  const answer = (key: string) => typeof checklist?.[key] === "string" ? checklist[key] as string : "";
  const unscopedRequest = !checklist && /^(Shower|Balcony) (Grout only|Silicone only|Grout and silicone)$/i.exec(lead.service || lead.enquiry || "");
  const savedAreas = unscopedRequest ? lead.areas?.split(",").map(area => area.trim()).filter(Boolean) ?? [] : [];
  const work = answer("work").toLowerCase();
  const isShower = Boolean(checklist && answer("location") !== "Balcony");
  const groutWork = work === "grout and silicone" || work === "grout only";
  const groutOnly = work === "grout only";
  const findJobTemplate = groutOnly ? byGroutOnlyCode : byCode;
  const jobTemplate = checklist && groutWork
    ? isShower ? jobShowerTemplate(answer, findJobTemplate) : findJobTemplate("BALCONY")
    : null;
  const legacyJoints = checklist?.siliconeJoints;
  const legacyCodes = (Array.isArray(legacyJoints) ? legacyJoints.join(",") : legacyJoints ?? "").toUpperCase().match(/\bC-[VH]-[IO]\b/g) ?? [];
  const siliconeItems = isShower
    ? (["verticalJoints", "horizontalJoints"] as const).flatMap((key) => {
      const joint = key === "verticalJoints" ? "V" : "H";
      const sides = showerJointSides(checklist?.[key]);
      if (sides.length) return sides.map(side => `C-${joint}-${side === "Inside" ? "I" : "O"}`);
      return legacyCodes.filter(code => code.startsWith(`C-${joint}-`));
    })
    : [];
  const matchingService = jobTemplate?.code || lead.service || lead.enquiry || "";
  const useCustomScope = Boolean(unscopedRequest || (checklist && !jobTemplate));
  const customerServices = [...(useCustomScope ? [] : parseCustomerServices(matchingService)), ...siliconeItems];
  const areas = lead.areas || "";
  const items: MatchedQuoteItem[] = [];
  const usedTemplateCodes = new Set<string>();

  for (const svc of customerServices) {
    const standard = findBestTemplateForService(svc, areas);
    const matched = (jobTemplate?.code === svc ? jobTemplate : null) || byCode(svc.toUpperCase())
      || (standard && templates.find(row => row.no === standard.no && row.code === standard.code));

    if (matched) {
      if (usedTemplateCodes.has(matched.code)) continue;
      usedTemplateCodes.add(matched.code);
      items.push({
        templateNo: matched.no,
        code: matched.code,
        service: matched.service,
        scope: matched.scope,
        price: Number(matched.price) || 0,
        qty: 1,
        matchedFrom: svc,
      });
    } else {
      // Custom item
      items.push({
        templateNo: "",
        code: "",
        service: svc,
        scope: lead.message || lead.notes || "",
        price: 0,
        qty: 1,
        matchedFrom: svc,
      });
    }
  }

  if (useCustomScope && (work !== "silicone only" || siliconeItems.length === 0)) {
    items.push({
      templateNo: "",
      code: "",
      service: unscopedRequest ? unscopedRequest[0] : `${answer("location") || "Shower"} — ${answer("work") || "Assessment"}`,
      scope: unscopedRequest
        ? [savedAreas[0], lead.message || lead.notes, "Confirm work and pricing."].filter(Boolean).join(" · ")
        : [answer("showerType"), answer("wallHeight"), answer("showerScope"), answer("workDetails"), answer("siliconeJoints"), answer("notes")].filter(Boolean).join(" · "),
      price: 0,
      qty: 1,
      matchedFrom: "Customer checklist",
    });
  }

  if (isShower && answer("balconyLeakage")) {
    const tileSizes = Array.isArray(checklist?.balconyTileSizes) && checklist.balconyTileSizes.length
      ? checklist.balconyTileSizes.join(", ") : answer("balconyTileSize");
    items.push({
      templateNo: "", code: "", service: "Balcony — additional work",
      scope: [answer("balconyArea") && `${answer("balconyArea")} m²`, `Leaking: ${answer("balconyLeakage")}`, tileSizes && `Tile sizes: ${tileSizes}`].filter(Boolean).join(" · "),
      price: 0, qty: 1, matchedFrom: "Customer checklist",
    });
  }

  lead.additionalBalconies?.forEach((balcony, index) => {
    items.push({
      templateNo: "", code: "", service: `Balcony ${index + 2} — additional work`,
      scope: [`${balcony.area} m²`, `Leaking: ${balcony.leakage}`, balcony.tileSizes.length ? `Tile sizes: ${balcony.tileSizes.join(", ")}` : ""].filter(Boolean).join(" · "),
      price: 0, qty: 1, matchedFrom: "Customer checklist",
    });
  });

  const additionalAreas = Array.isArray(checklist?.additional) ? checklist.additional : savedAreas.slice(1);
  for (const area of additionalAreas.map(value => value.trim()).filter(Boolean)) {
    const matched = findAreaTemplate(area, templates);
    items.push({
      templateNo: matched?.no ?? "", code: matched?.code ?? "", service: matched?.service ?? area,
      scope: matched?.scope ?? "",
      price: matched?.price ?? 0, qty: 1, matchedFrom: "Checklist: additional area",
    });
  }

  // If customer reported cracked/loose tiles and not yet in quote, suggest cracked tile repair
  const damagedTiles = lead.damagedTiles || "";
  const damaged = damagedTiles.toLowerCase();
  if (!["CT - GROUTIX TO SUPPLY & INSTALL", "TILE REPAIR", "CT - (CLIENT TO SOURCE)"].some(code => usedTemplateCodes.has(code))) {
    const legacyCondition = /loose|drummy/.test(damaged) ? "Repair" : "Replace";
    const generalActions = checklist?.tileActions?.length ? checklist.tileActions : answer("tileAction");
    const tileGroups = new Map<string, { qty: number; details: string[] }>();
    for (const area of ["wall", "floor"] as const) {
      const saved = new RegExp(`(?:^|,\\s*)(\\d+\\+?) ${area}\\b([^,]*)`).exec(damaged);
      const count = answer(`${area}Tiles`) || saved?.[1] || "";
      if (!/^[1-9]\d*\+?$/.test(count)) continue;

      const areaActions = checklist?.[`${area}TileActions`];
      const selected = Array.isArray(areaActions) && areaActions.length
        ? areaActions
        : saved?.[2].match(/repair|replace/g) || generalActions;
      const actions = Array.isArray(selected) ? selected : selected ? [selected] : [];
      const distinctActions = [...new Set(actions.map(value => value.toLowerCase()))];
      let code = "";
      if (distinctActions.length === 1 && !count.endsWith("+")) {
        if (distinctActions[0] === "repair") code = "TILE REPAIR";
        if (distinctActions[0] === "replace") code = "CT - GROUTIX TO SUPPLY & INSTALL";
      }
      const group = tileGroups.get(code) ?? { qty: 0, details: [] };
      group.qty += Number.parseInt(count, 10);
      group.details.push(`${count} ${area} tiles${actions.length ? ` (${actions.join(", ")})` : ""}`);
      tileGroups.set(code, group);
    }

    if (tileGroups.size === 0 && /cracked|loose|drummy/.test(damaged)) {
      tileGroups.set(legacyCondition === "Repair" ? "TILE REPAIR" : "CT - GROUTIX TO SUPPLY & INSTALL", { qty: 1, details: [damagedTiles] });
    }
    for (const [code, { qty, details }] of tileGroups) {
      const template = code && byCode(code);
      const detail = details.join(" · ");
      items.push({
        templateNo: template ? template.no : "",
        code: template ? template.code : "",
        service: template ? template.service : "Tile work — confirm scope and quantity",
        scope: template ? template.scope : detail,
        price: template ? Number(template.price) || 0 : 0,
        qty: template ? qty : 1,
        matchedFrom: `Customer condition: ${detail}`,
      });
    }
  }

  return items;
}
