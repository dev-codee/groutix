export const INSPECTION_COMPLETION_METHODS = {
  onsite: "Onsite",
  online: "Online",
} as const;

export type InspectionCompletionMethod = keyof typeof INSPECTION_COMPLETION_METHODS;

export function isInspectionCompletionMethod(value: unknown): value is InspectionCompletionMethod {
  return value === "onsite" || value === "online";
}

export function inspectionCompletedLabel(method?: InspectionCompletionMethod): string {
  return isInspectionCompletionMethod(method)
    ? `Inspection Completed (${INSPECTION_COMPLETION_METHODS[method]})`
    : "Inspection Completed";
}
