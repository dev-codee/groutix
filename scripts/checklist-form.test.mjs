import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadTs } from "./test-ts-loader.mjs";

const { DEFAULT_CHECKLIST_FORM, checklistOptions, sanitizeChecklistForm } = loadTs("lib/checklistForm.ts");

test("Smart Quote renders the reference HTML checkbox groups and colored section states", () => {
  const { default: SmartQuoteChecklist } = loadTs("components/home/SmartQuoteChecklist.tsx");
  const html = renderToStaticMarkup(React.createElement(SmartQuoteChecklist, {
    id: "quote",
    areas: [{ type: "Ensuite", answers: {
      showerType: "Single Shower", vertical: "Both (Inside & Outside)", horizontal: "Inside", leaking: "Yes", cracked: "Yes",
    } }],
    errors: { "smart-0-walls": "Enter a valid measurement or count.", "smart-0-leakReport": "Complete this field." },
    onChange() {}, photos: [], onAddPhotos() {}, onRemovePhoto() {},
  }));
  assert.match(html, /3\. Wall Height[\s\S]*4\. Select Shower Type/);
  assert.match(html, /from-\[#08743b\] to-\[#1a9a50\]/);
  assert.match(html, /from-\[#a51f2b\] to-\[#d83b43\]/);
  assert.match(html, /from-\[#07358f\] to-\[#0877df\]/);
  assert.match(html, /aria-labelledby="quotesmart-0-leakReport-label"[^>]*class="[^"]*border-red-600/);
  assert.match(html, /type="checkbox"[^>]*checked=""\/>Single Shower/);
  assert.match(html, /type="checkbox"[^>]*checked=""\/>Both \(Inside &amp; Outside\)/);
  assert.match(html, /Cracked tiles · wall quantity<\/p><div class="flex flex-wrap items-start gap-2"><div class="w-28">[\s\S]*?\/>Repair[\s\S]*?\/>Replace/);
  assert.match(html, /aria-label="Decrease: Cracked tiles · wall quantity"/);
  assert.match(html, /aria-label="Increase: Cracked tiles · floor quantity"/);
  assert.match(html, /Both \(Inside &amp; Outside\)<\/span><\/label><label[^>]*><span[^>]*><input type="checkbox"[^>]*aria-invalid="false"\/>No/);
  const radios = [...html.matchAll(/<input type="radio"[^>]*name="([^"]+)"[^>]*>/g)].map(match => match[1]);
  assert.deepEqual(radios, Array(3).fill("quotesmart-0-wallHeight").concat(Array(2).fill("quotesmart-0-selective")));
  const selects = [...html.matchAll(/<select[^>]*>/g)].map(match => match[0]);
  assert.equal(selects.length, 1);
  assert.match(selects[0], /leakDuration/);
  assert.equal([...html.matchAll(/type="file"/g)].length, 3);
  for (const id of ["quotesmart-0-shower-photo", "quotesmart-0-shower-leak-photo"]) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
});

test("Smart Quote keeps one wall height and requires a scope or selective details", () => {
  const { parseSmartQuoteAreas, smartQuoteErrors } = loadTs("lib/smartQuoteChecklist.ts");
  const input = [{ type: "Ensuite", answers: {
    wallHeight: ["Up to shower screen height", "To ceiling"], scope: "Walls Only", selective: "Yes",
  } }];
  const stored = parseSmartQuoteAreas(JSON.stringify(input), { preserveStoredAnswers: true });
  assert.equal(stored[0].answers.wallHeight.length, 2);
  const selective = parseSmartQuoteAreas(JSON.stringify(input));
  assert.equal(selective[0].answers.wallHeight, "Up to shower screen height");
  assert.equal(selective[0].answers.scope, undefined);
  assert.equal(smartQuoteErrors(selective)["smart-0-scope"], undefined);
  assert.ok(smartQuoteErrors(selective)["smart-0-selectiveDetails"]);

  const standard = parseSmartQuoteAreas(JSON.stringify([{ type: "Ensuite", answers: { selective: "No" } }]));
  assert.ok(smartQuoteErrors(standard)["smart-0-scope"]);
  assert.equal(smartQuoteErrors(standard)["smart-0-selectiveDetails"], undefined);
});

test("photo reminders target the shower and only the areas reporting a leak", () => {
  const { smartPhotoReminders } = loadTs("components/home/SmartQuoteChecklist.tsx");
  const reminders = smartPhotoReminders([
    { type: "Ensuite", answers: { leaking: "Yes" } },
    { type: "Main Bathroom", answers: { leaking: "No" } },
    { type: "Balcony", answers: { leaking: "Yes" } },
    { type: "Others", answers: {} },
  ]);
  assert.deepEqual(Array.from(reminders, ({ area, group }) => [area, group]), [
    [0, "shower"], [0, "shower-leak"], [1, "shower"], [2, "balcony-leak"],
  ]);
});

test("a missing quote photo highlights a picker inside each supported area checklist", () => {
  const { default: SmartQuoteChecklist } = loadTs("components/home/SmartQuoteChecklist.tsx");
  for (const [type, group] of [
    ["Ensuite", "shower"], ["Main Bathroom", "shower"], ["Balcony", "balcony-location"],
    ["Bathroom Floor", "floor-work"], ["Others", "other-details"],
  ]) {
    const props = {
      id: "quote", areas: [{ type, answers: {} }], errors: {}, photos: [],
      onChange() {}, onAddPhotos() {}, onRemovePhoto() {},
    };
    const highlighted = renderToStaticMarkup(React.createElement(SmartQuoteChecklist, {
      ...props, needsPhoto: true, showMissingPhoto: true,
    }));
    const picker = highlighted.match(/<input[^>]*type="file"[^>]*aria-invalid="true"[^>]*>/g);
    assert.equal(picker?.length, 1, type);
    assert.ok(picker[0].includes(`id="quotesmart-0-${group}-photo"`), type);
    assert.match(highlighted, /Please add at least one photo of the area before sending your quote request/);
    const withPhoto = renderToStaticMarkup(React.createElement(SmartQuoteChecklist, {
      ...props, needsPhoto: false, showMissingPhoto: true,
    }));
    assert.doesNotMatch(withPhoto, /type="file"[^>]*aria-invalid="true"/);
  }
});

test("global checklist wording changes without changing quote answer codes", () => {
  const form = sanitizeChecklistForm({
    ...DEFAULT_CHECKLIST_FORM,
    fields: { ...DEFAULT_CHECKLIST_FORM.fields, showerType: "What size is your shower?" },
    optionLabels: { ...DEFAULT_CHECKLIST_FORM.optionLabels, showerType: { SS: "One person", DS: "Two people" } },
    additionalAreas: ["Kitchen", "Kitchen", "Laundry"],
  });
  assert.equal(form.fields.showerType, "What size is your shower?");
  assert.deepEqual(Array.from(checklistOptions(form, "showerType"), option => Array.from(option)), [["SS", "One person"], ["DS", "Two people"]]);
  assert.deepEqual(Array.from(form.additionalAreas), ["Kitchen", "Laundry"]);
});

test("a manager can publish the same checklist settings used on the website and emailed Step 2", async () => {
  let saved = { form: {} };
  const { getChecklistForm, saveChecklistForm } = loadTs("lib/checklistFormServer.ts", {
    "./mongodb": {
      isMongoConfigured: () => true,
      getDb: async () => ({ collection: () => ({
        findOne: async () => saved,
        updateOne: async (_where, update) => {
          for (const [field, value] of Object.entries(update.$set)) {
            if (field.startsWith("form.")) saved.form[field.slice(5)] = value;
            else saved[field] = value;
          }
        },
      }) }),
    },
  });
  const response = { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } };
  const settingsProvider = { getChecklistForm, saveChecklistForm };
  const { PUT } = loadTs("app/api/admin/settings/checklist-form/route.ts", {
    "next/server": response,
    "@/lib/adminAuth": { verifyRequestSession: async () => ({ role: "manager", username: "manager" }) },
    "@/lib/mongodb": { isMongoConfigured: () => true },
    "@/lib/checklistFormServer": settingsProvider,
  });
  const publish = await PUT({ json: async () => ({ form: {
    ...DEFAULT_CHECKLIST_FORM,
    job: {
      copy: { banner: "Tell us about your job", emailedTitle: "Your checklist", showerType: "Shower size" },
      optionLabels: { Single: "Small shower" },
      hiddenSections: ["mosaic", "work"],
      additionalAreas: ["Laundry"],
      photoCategories: ["Drain close-up"],
      questions: [{ id: "access", label: "How do we access the property?", type: "text", required: true }],
    },
  } }) });
  assert.equal(publish.status, 200);
  assert.equal(saved.updatedBy, "manager");
  const { job: _job, ...legacy } = DEFAULT_CHECKLIST_FORM;
  const legacyUpdate = await PUT({ json: async () => ({ form: { ...legacy, title: "Legacy form title" } }) });
  assert.equal(legacyUpdate.status, 200);
  assert.equal(legacyUpdate.body.form.job.copy.banner, "Tell us about your job");

  const { GET } = loadTs("app/api/checklist-settings/route.ts", {
    "next/server": response, "@/lib/checklistFormServer": settingsProvider,
  });
  const { settings } = (await GET()).body;
  assert.equal(settings.copy.banner, "Tell us about your job");
  assert.equal(settings.optionLabels.Single, "Small shower");
  assert.deepEqual(Array.from(settings.hiddenSections), ["mosaic"]);
  assert.deepEqual(Array.from(settings.photoCategories), ["Drain close-up"]);

  const { default: EmailedChecklist } = loadTs("app/checklist/[id]/job/page.tsx", {
    "@/lib/checklistFormServer": settingsProvider,
    "@/lib/quoteChecklistLink": { initialChecklistRevision: "initial", verifyJobChecklistLink: () => true },
    "@/lib/submissions": { getSubmission: async () => ({
      quoteChecklist: { location: "Main bathroom shower" },
      jobChecklistCustomAnswers: [{ id: "access", label: "Old label", value: "Use the side gate" }],
    }) },
    "@/components/home/QuoteFormV2": { __esModule: true, default: function QuoteFormV2() {} },
  });
  const element = await EmailedChecklist({ params: Promise.resolve({ id: "lead-1" }), searchParams: Promise.resolve({ token: "valid", revision: "initial" }) });
  const emailed = element.props.children.props.children.props.checklistRequest;
  assert.equal(JSON.stringify(emailed.settings), JSON.stringify(settings));
  assert.equal(emailed.areas[0].type, "Main Bathroom");
  assert.equal(emailed.customAnswers[0].value, "Use the side gate");
});

test("the signed email checklist saves shared notes and quote suggestions on the existing lead", async () => {
  const settings = {
    ...DEFAULT_CHECKLIST_FORM.job,
    questions: [{ id: "legacy-access", label: "Legacy question", type: "text", options: [], required: true }],
  };
  const writes = [];
  const lead = { id: "lead-1", jobChecklistCustomAnswers: [{ id: "retired", label: "Prior access note", value: "Ring the bell" }] };
  const submissions = {
    getSubmission: async () => lead,
    saveResentJobChecklist: async (...args) => {
      writes.push(args);
      lead.quoteChecklistRevision = "consumed";
      return true;
    },
  };
  const { POST } = loadTs("app/api/checklist/[id]/job/route.ts", {
    "next/server": { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    "@/lib/submissions": submissions,
    "@/lib/checklistFormServer": { getChecklistForm: async () => ({ job: settings }) },
    "@/lib/quoteChecklistLink": { initialChecklistRevision: "initial", verifyJobChecklistLink: (_id, _revision, token) => token === "valid" },
    "@/lib/rateLimit": { rateLimit: () => true },
    "@/lib/quotePhotoUpload": { readQuotePhotos: async () => ({ submissionPhotos: [{ name: "sink.jpg" }] }) },
  });
  const params = { params: Promise.resolve({ id: "lead-1" }) };
  const post = (areas, token = "valid") => POST({
    formData: async () => new Map([
      ["token", token], ["revision", "initial"],
      ["smartQuoteAreas", JSON.stringify(areas)], ["smartQuoteNotes", "Please call first."],
    ]),
  }, params);
  const areas = [
    { type: "Ensuite", answers: {
      walls: "3", showerType: "Single Shower", wallHeight: ["To ceiling"], work: "Both", scope: "Walls & Floor", selective: "No",
      vertical: "No", horizontal: "No", cracked: "No", loose: "No", leaking: "No",
    } },
    { type: "Others", answers: { locations: ["Kitchen"], details: "Seal behind the sink." } },
  ];
  assert.equal((await post(areas, "invalid")).status, 401);
  const missing = await post([{ type: "Others", answers: { locations: ["Kitchen"] } }]);
  assert.equal(missing.status, 400);
  assert.ok(missing.body.errors["smart-0-details"]);
  const incompleteShower = await post([{ ...areas[0], answers: { ...areas[0].answers,
    selective: "", cracked: "Yes", "cracked-wall": "2", "cracked-floor": "",
  } }]);
  assert.equal(incompleteShower.status, 400);
  assert.ok(incompleteShower.body.errors["smart-0-selective"]);
  assert.ok(incompleteShower.body.errors["smart-0-cracked-floor"]);
  assert.ok(incompleteShower.body.errors["smart-0-cracked-wall-action"]);
  assert.equal(incompleteShower.body.errors["smart-0-leakLocation"], undefined);
  assert.equal(writes.length, 0);
  assert.equal((await post(areas)).status, 200);
  assert.equal((await post(areas)).status, 200);
  assert.equal(writes.length, 1);
  const [id, revision, saved, , photos] = writes[0];
  assert.equal(id, "lead-1");
  assert.equal(revision, "initial");
  assert.equal(photos[0].name, "sink.jpg");
  assert.match(saved.message, /Seal behind the sink\.[\s\S]*Please call first\.[\s\S]*Prior access note: Ring the bell/);
  const { getMatchedQuoteItemsForLead } = loadTs("lib/serviceMatching.ts");
  const items = getMatchedQuoteItemsForLead(saved);
  assert.ok(items.some(item => item.code === "EN-SS-WF-TC-EG"));
  assert.match(saved.message, /Vertical joints: No\nHorizontal joints: No/);
  assert.ok(items.every(item => !/^C-[VH]-/.test(item.code)));
  const other = items.find(item => item.service === "Kitchen");
  assert.equal(other.code, "");
  assert.equal(other.scope, "Seal behind the sink.");
});

test("custom answers use published labels, enforce required choices and appear in the quote request", () => {
  const { sanitizeJobChecklistSettings, validateJobChecklistAnswers } = loadTs("lib/jobChecklistSettings.ts");
  const { normalizeJobChecklist, jobChecklistErrors, jobChecklistText } = loadTs("lib/quoteJobChecklist.ts");
  const settings = sanitizeJobChecklistSettings({
    questions: [{ id: "access", label: "Access method", type: "single", options: ["Side gate"], required: true }],
  });
  const checklist = normalizeJobChecklist({ work: "Grout only", location: "Main bathroom shower", showerScope: "Floor only" });
  assert.ok(jobChecklistErrors(checklist, "No", [], [], settings)["custom-access"]);
  const posted = [{ id: "access", label: "Untrusted label", value: "Side gate" }];
  const valid = validateJobChecklistAnswers(posted, settings);
  assert.equal(valid.answers[0].label, "Access method");
  assert.equal(Object.keys(valid.errors).length, 0);
  assert.match(jobChecklistText({ work: "Grout only" }, "No", [], [], valid.answers), /Access method: Side gate/);
  assert.ok(validateJobChecklistAnswers([{ ...posted[0], value: "Unknown choice" }], settings).errors["custom-access"]);
});

test("the shared form renders published labels and accepts balcony dimensions", () => {
  const { default: QuoteChecklist, emptyChecklist } = loadTs("components/QuoteChecklist.tsx");
  const { sanitizeJobChecklistSettings } = loadTs("lib/jobChecklistSettings.ts");
  const { balconyAreaSquareMetres, parseAdditionalBalconies } = loadTs("lib/quoteBalconies.ts");
  const { describeJobChecklist, jobChecklistErrors } = loadTs("lib/quoteJobChecklist.ts");
  const settings = sanitizeJobChecklistSettings({
    copy: { showerType: "Size of the shower" }, optionLabels: { Single: "Single stall" }, hiddenSections: ["mosaic"],
  });
  const checklist = { ...emptyChecklist, work: "Grout and silicone", includeBalcony: "Yes", balconyLeakage: "No", balconyArea: "3 x 5" };
  const html = renderToStaticMarkup(React.createElement(QuoteChecklist, { id: "test", checklist, leaking: "", settings, onChange() {} }));
  assert.match(html, /Size of the shower/);
  assert.match(html, /Single stall/);
  assert.match(html, /placeholder="3 x 5"/);
  assert.doesNotMatch(html, /7\. Mosaic Tiles/);
  assert.equal(Object.keys(jobChecklistErrors(checklist, "", [])).length, 0);
  assert.equal(describeJobChecklist(checklist, "", []).quoteChecklist.balconyArea, "15");
  assert.equal(balconyAreaSquareMetres("2.5 × 3.2"), "8");
  assert.equal(balconyAreaSquareMetres("6.5"), "6.5");
  assert.equal(balconyAreaSquareMetres("3 x 0"), undefined);
  assert.equal(parseAdditionalBalconies(JSON.stringify([{ leakage: "No", area: "3 X 5", tileSizes: [] }]))[0].area, "15");
});
