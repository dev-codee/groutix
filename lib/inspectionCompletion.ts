export const INSPECTION_COMPLETION_METHODS = {
  onsite: "Onsite",
  online: "Online",
} as const;

export type InspectionCompletionMethod = keyof typeof INSPECTION_COMPLETION_METHODS;
export const INSPECTION_COMPLETION_CHOICES = ["onsite", "online"] as const;

export function isInspectionCompletionMethod(value: unknown): value is InspectionCompletionMethod {
  return value === "onsite" || value === "online";
}

export function inspectionCompletedLabel(method?: InspectionCompletionMethod): string {
  return isInspectionCompletionMethod(method)
    ? `Inspection Completed (${INSPECTION_COMPLETION_METHODS[method]})`
    : "Inspection Completed";
}

export function inspectionStatusValue(status: string, method?: InspectionCompletionMethod): string {
  return status === "Inspection Completed" ? inspectionCompletedLabel(method) : status;
}

export function inspectionStatusChange(value: string): { status: string; inspectionCompletionMethod?: InspectionCompletionMethod } {
  const method = INSPECTION_COMPLETION_CHOICES.find(choice => value === inspectionCompletedLabel(choice));
  return method ? { status: "Inspection Completed", inspectionCompletionMethod: method } : { status: value };
}
