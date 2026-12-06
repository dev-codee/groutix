import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { parseAdditionalBalconies, type QuoteBalcony } from "@/lib/quoteBalconies";
import { initialChecklistRevision, verifyJobChecklistLink } from "@/lib/quoteChecklistLink";
import { describeJobChecklist, jobChecklistErrors, normalizeJobChecklist, parseAdditionalShowers, type AdditionalShower } from "@/lib/quoteJobChecklist";
import { readQuotePhotos } from "@/lib/quotePhotoUpload";
import { getSubmission, saveResentJobChecklist } from "@/lib/submissions";
import { getChecklistForm } from "@/lib/checklistFormServer";
import { parseJobChecklistAnswers, validateJobChecklistAnswers } from "@/lib/jobChecklistSettings";
import { describeSmartQuote, parseSmartQuoteAreas, SMART_QUOTE_KEY, smartQuoteErrors } from "@/lib/smartQuoteChecklist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Invalid checklist submission." }, { status: 400 });

  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  const revision = field("revision");
  if (!verifyJobChecklistLink(id, revision, field("token"))) {
    return NextResponse.json({ error: "Invalid checklist link." }, { status: 401 });
  }
  const lead = await getSubmission(id);
  if (!lead) return NextResponse.json({ error: "Checklist not found." }, { status: 404 });
  if ((lead.quoteChecklistRevision ?? initialChecklistRevision) !== revision) return NextResponse.json({ ok: true });
  if (lead.checklistSubmittedAt && lead.quoteChecklist) return NextResponse.json({ ok: true });
  if (!rateLimit(`job-checklist:${id}`, 12, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again shortly." }, { status: 429 });
  }

  const { job: settings } = await getChecklistForm();
  let job: ReturnType<typeof describeJobChecklist> | ReturnType<typeof describeSmartQuote>;
  let additionalBalconies: QuoteBalcony[] = [];
  let additionalShowers: AdditionalShower[] = [];
  try {
    const customInput = parseJobChecklistAnswers(field("checklistCustomAnswers"));
    const custom = validateJobChecklistAnswers(customInput, settings);
    const currentQuestions = new Set(settings.questions.map(question => question.id));
    const customAnswers = [
      ...(lead.jobChecklistCustomAnswers ?? []).filter(answer => !currentQuestions.has(answer.id)),
      ...custom.answers,
    ];
    const rawSmartAreas = form.get(SMART_QUOTE_KEY);
    let errors: Record<string, string>;
    if (rawSmartAreas != null) {
      const areas = parseSmartQuoteAreas(rawSmartAreas);
      errors = smartQuoteErrors(areas);
      const notes = field("smartQuoteNotes").trim().slice(0, 1000);
      const savedCustom = new Map((lead.jobChecklistCustomAnswers ?? []).map(answer => [answer.id, answer]));
      for (const answer of custom.answers) savedCustom.set(answer.id, answer);
      job = describeSmartQuote(areas, notes, [...savedCustom.values()]);
    } else {
      // Accept the previous payload for customers who already had the form open.
      const checklist = normalizeJobChecklist(JSON.parse(field("checklist")));
      checklist.customAnswers = customInput;
      const balconiesRaw = field("additionalBalconies");
      additionalBalconies = balconiesRaw ? parseAdditionalBalconies(balconiesRaw) : [];
      additionalShowers = parseAdditionalShowers(field("additionalShowers"));
      const leaking = checklist.location === "Balcony" ? "" : field("leaking");
      errors = jobChecklistErrors(checklist, leaking, additionalBalconies, additionalShowers, settings);
      checklist.customAnswers = customAnswers;
      for (const { checklist } of additionalShowers) checklist.customAnswers = validateJobChecklistAnswers(checklist.customAnswers, settings).answers;
      job = describeJobChecklist(checklist, leaking, additionalBalconies);
    }
    if (Object.keys(errors).length) {
      return NextResponse.json({ error: "Complete the highlighted checklist fields.", errors, settings }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Check the area details and try again." }, { status: 400 });
  }

  const uploaded = await readQuotePhotos(form, { cloudinaryOnly: true, categories: settings.photoCategories });
  if (!uploaded) return NextResponse.json({ error: "Please upload smaller images." }, { status: 400 });

  const saved = await saveResentJobChecklist(id, revision, job, additionalBalconies, uploaded.submissionPhotos, additionalShowers);
  if (!saved) {
    const current = await getSubmission(id);
    if (!current || (current.quoteChecklistRevision ?? initialChecklistRevision) === revision) {
      return NextResponse.json({ error: "Could not save the checklist. Please try again." }, { status: 503 });
    }
  }
  return NextResponse.json({ ok: true });
}
