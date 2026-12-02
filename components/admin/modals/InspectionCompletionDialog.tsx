"use client";

import { useEffect, useRef } from "react";
import { inspectionCompletedLabel, isInspectionCompletionMethod, type InspectionCompletionMethod } from "@/lib/inspectionCompletion";

export function InspectionCompletionDialog({ onClose }: { onClose: (method: InspectionCompletionMethod | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="inspection-completion-title"
      onClose={event => {
        const value = event.currentTarget.returnValue;
        onClose(isInspectionCompletionMethod(value) ? value : null);
      }}
      className="m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id="inspection-completion-title" className="text-lg font-bold">How was the inspection completed?</h2>
      <form method="dialog" className="mt-4 grid gap-2">
        <button value="onsite" className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-semibold hover:bg-slate-50">
          {inspectionCompletedLabel("onsite")}
        </button>
        <button value="online" className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-semibold hover:bg-slate-50">
          {inspectionCompletedLabel("online")}
        </button>
        <button value="cancel" autoFocus className="justify-self-end rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
      </form>
    </dialog>
  );
}
