import { getLeadBrand } from "@/lib/leadBrand";
import type { Metadata } from "next";
import QuoteFormV2 from "@/components/home/QuoteFormV2";
import { initialChecklistRevision, verifyJobChecklistLink } from "@/lib/quoteChecklistLink";
import { jobChecklistText, normalizeJobChecklist, prefillSmartQuoteAreas } from "@/lib/quoteJobChecklist";
import { getSubmission } from "@/lib/submissions";
import { getChecklistForm } from "@/lib/checklistFormServer";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Job Checklist", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function JobChecklistPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; revision?: string }>;
}) {
  const { id } = await params;
  const { token, revision } = await searchParams;
  const lead = typeof token === "string" && typeof revision === "string" && verifyJobChecklistLink(id, revision, token)
    ? await getSubmission(id)
    : null;
  const completed = Boolean(lead?.checklistSubmittedAt && lead.quoteChecklist);
  const settings = lead && !completed && (lead.quoteChecklistRevision ?? initialChecklistRevision) === revision ? (await getChecklistForm()).job : undefined;

  return (
    <main className="public-page min-h-screen bg-slate-100 px-3 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        {!lead || !token || !revision ? (
          <p role="alert" className="rounded-lg bg-white p-5 text-slate-800">This checklist link is invalid. Please ask the sender to resend it.</p>
        ) : (lead.quoteChecklistRevision ?? initialChecklistRevision) !== revision ? (
          <div className="rounded-lg bg-white p-5 text-slate-800">
            <h1 className="text-lg font-bold">Checklist received</h1>
            <p className="mt-1 text-sm">{getLeadBrand(lead.leadBrand).name} already received this checklist.</p>
          </div>
        ) : completed ? (
          <section className="rounded-lg bg-white p-5 text-slate-800">
            <h1 className="text-lg font-bold">Your completed checklist</h1>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm">{jobChecklistText(lead.quoteChecklist, lead.leaking, lead.additionalBalconies, lead.additionalShowers, lead.jobChecklistCustomAnswers)}</p>
          </section>
        ) : (
          <QuoteFormV2 idPrefix="emailed-checklist" checklistRequest={{
            leadId: id,
            token,
            revision,
            areas: prefillSmartQuoteAreas(lead),
            summaryNotes: initialNotes(lead.quoteChecklist),
            customAnswers: lead.jobChecklistCustomAnswers ?? [],
            photoCount: lead.photos?.length ?? lead.photosCount ?? 0,
            settings,
          }} />
        )}
      </div>
    </main>
  );
}

function initialNotes(answers: unknown) {
  const checklist = normalizeJobChecklist(answers);
  return [checklist.summaryNotes, checklist.workDetails, checklist.notes].filter(Boolean).join("\n").slice(0, 1000);
}
