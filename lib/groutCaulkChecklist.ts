import { cleanSmartAreas, describeSmartQuote, type SmartQuoteArea } from "./smartQuoteChecklist";

/** The Grout & Caulk website sends the labels from its checklist. */
export function groutCaulkQuoteChecklist(value: unknown, notes: string) {
  if (!Array.isArray(value)) return undefined;
  const areas = value.slice(0, 6).map(area => {
    const entries = Object.entries(area?.answers || {});
    const choices = new Set(entries.flatMap(([label, answer]) =>
      Array.isArray(answer) && answer.length ? [label.trim()] : []));
    const pick = (values: string[]) => values.find(label => choices.has(label)) || "";
    const field = (pattern: RegExp) => {
      const value = entries.find(([label, answer]) => pattern.test(label) && typeof answer === "string")?.[1];
      return typeof value === "string" ? value : "";
    };
    const selectiveDetails = field(/tiles height on shower walls/i);
    // Joint labels are repeated in the source form. Leave them for staff to
    // review instead of assuming a selected joint applies to both directions.
    const answers: SmartQuoteArea["answers"] = {
      work: pick(["Silicone only", "Grout only", "Both"]),
      showerType: pick(["Single Shower", "Extended Shower", "Double Shower"]),
      scope: pick(["Walls & Floor", "Walls Only", "Floor Only"]),
      wallHeight: ["Up to shower screen height", "To ceiling", "Above shower height but not to ceiling"]
        .filter(label => choices.has(label)),
      walls: field(/^number of tiled walls/i),
      selective: selectiveDetails ? "Yes" : "No",
      selectiveDetails,
      level: pick(["Ground Floor", "1st Floor", "2nd Floor", "Other"]),
      length: field(/\blength\b/i),
      width: field(/\bwidth\b/i),
      details: field(/details|describe the area/i),
      locations: ["Kitchen", "Bathtub", "Vanity / Basin", "Laundry / Other tiled area"]
        .filter(label => choices.has(label) || (label === "Vanity / Basin" && choices.has("Vanity"))),
    };
    return { type: area?.label, answers };
  });
  const cleaned = cleanSmartAreas(areas).filter(area => area.type);
  return cleaned.length ? describeSmartQuote(cleaned, notes).quoteChecklist : undefined;
}
