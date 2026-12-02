"use client";

import { useRef, useState } from "react";
import { inspectionCompletedLabel, INSPECTION_COMPLETION_CHOICES, INSPECTION_COMPLETION_METHODS, type InspectionCompletionMethod } from "@/lib/inspectionCompletion";

export function InspectionCompletionButtons({ onComplete, disabled, className }: {
  onComplete: (method: InspectionCompletionMethod) => Promise<boolean | void>;
  disabled?: boolean;
  className: string;
}) {
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);

  async function complete(method: InspectionCompletionMethod) {
    if (saving.current || disabled) return;
    saving.current = true;
    setBusy(true);
    try {
      await onComplete(method);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <div role="group" aria-label="Complete inspection" className="flex flex-wrap gap-1.5">
    {INSPECTION_COMPLETION_CHOICES.map(method => (
      <button key={method} type="button" disabled={disabled || busy} onClick={() => void complete(method)}
        className={`${className} cursor-pointer disabled:cursor-default disabled:opacity-50`}>
        Complete {INSPECTION_COMPLETION_METHODS[method]}
      </button>
    ))}
  </div>;
}

export function InspectionCompletionOptions({ showLegacy }: { showLegacy: boolean }) {
  return <>
    {showLegacy && <option value="Inspection Completed" disabled>Inspection Completed</option>}
    {INSPECTION_COMPLETION_CHOICES.map(method => {
      const label = inspectionCompletedLabel(method);
      return <option key={method} value={label}>{label}</option>;
    })}
  </>;
}
