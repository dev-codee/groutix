import assert from "node:assert/strict";
import test from "node:test";
import { loadTs } from "./test-ts-loader.mjs";
import * as pdf from "pdf-lib";

test("partner intake authenticates and stores one branded lead with the photo and inspection preference", async () => {
  const documents = new Map();
  const { POST } = loadTs("app/api/intake/groutncaulk/route.ts", {
    "@/lib/submissions": {
      getSubmission: async id => documents.get(id),
      recordSubmission: async (entry, id) => {
        documents.set(id.toHexString(), entry);
        return id.toHexString();
      },
    },
    "@/lib/quotePhotoUpload": {
      readQuotePhotos: async form => ({
        submissionPhotos: form.getAll("photos").map((file, i) => ({ name: file.name, category: form.getAll("photoCategory")[i] })),
      }),
    },
  }, { Response, File, process: { env: { GROUTNCAULK_INTAKE_SECRET: "mock-intake-secret" } } });
  function request(secret) {
    const form = new FormData();
    form.set("requestId", "94d4f74d-0c41-4cb0-a147-90808989e055");
    form.set("lead", JSON.stringify({
      name: "Test Customer", phone: "0412345678", email: "test@example.test", address: "10 Test Road",
      service: "Ensuite", quoteRequestMode: "inspection", message: "Preferred visit time: Monday morning",
      leadBrand: "groutix", status: "Paid",
      checklistAreas: [{ label: "Ensuite", answers: {
        "Single Shower": ["on"], "Floor Only": ["on"], "Grout only": ["on"],
      } }],
    }));
    form.set("photos", new File(["test"], "ensuite.jpg", { type: "image/jpeg" }));
    form.set("photoCategory", "Ensuite");
    return new Request("http://localhost/api/intake/groutncaulk", {
      method: "POST", body: form, headers: { Authorization: "Bearer " + secret },
    });
  }
  assert.equal((await POST(request("wrong"))).status, 401);
  assert.deepEqual(await (await POST(request("mock-intake-secret"))).json(), { saved: true });
  assert.deepEqual(await (await POST(request("mock-intake-secret"))).json(), { saved: true, duplicate: true });
  assert.equal(documents.size, 1);
  const lead = [...documents.values()][0];
  assert.equal(lead.leadBrand, "groutncaulk");
  assert.equal(lead.status, undefined);
  assert.equal(lead.sourcePage, "https://groutncaulk.com/");
  assert.equal(lead.quoteRequestMode, "inspection");
  assert.match(lead.message, /Monday morning/);
  assert.equal(lead.photos[0].category, "Ensuite");
  const { getQuoteMatchesForLead } = loadTs("lib/serviceMatching.ts");
  const suggested = getQuoteMatchesForLead(lead).items;
  assert.ok(suggested.some(item => item.code === "EN-SS-FO-EG" && /Flexi Grout/i.test(item.service + " " + item.scope)));
  assert.ok(suggested.every(item => !/Epoxy|Polymer/i.test(item.service + " " + item.scope)));
});

test("the partner catalogue and saved drafts keep Flexi grout items and reject Polymer grout", () => {
  const { SERVICE_TEMPLATES } = loadTs("lib/serviceTemplates.ts");
  const { flexiGroutCatalog, isPolymerGrout, prepareFlexiGroutQuote } = loadTs("lib/flexiGrout.ts");
  const catalogue = flexiGroutCatalog(SERVICE_TEMPLATES);
  assert.ok(SERVICE_TEMPLATES.some(isPolymerGrout));
  assert.ok(catalogue.some(row => /Flexi Grout/i.test(row.service)));
  assert.ok(catalogue.some(row => row.code === "C-V-I"));
  assert.ok(catalogue.every(row => !isPolymerGrout(row)));
  assert.throws(() => prepareFlexiGroutQuote({ quoteItems: [{ code: "EN-SS-FO-PG", service: "Shower Floor" }] }), /Select the matching Flexi Grout/i);
  const saved = prepareFlexiGroutQuote({ quoteItems: [{ code: "EN-SS-FO-EG", service: "Shower Floor – Epoxy Grout", price: 400 }] });
  assert.equal(saved.quoteItems[0].service, "Shower Floor – Flexi Grout");
  assert.equal(saved.quoteItems[0].price, 400);
});

test("editing a Grout & Caulk item does not change the Groutix library", async () => {
  const { replaceQuoteTemplate, getAllQuoteTemplates } = loadTs("lib/quoteTemplates.ts", {
    "@/lib/mongodb": { isMongoConfigured: () => false },
  });
  const original = (await getAllQuoteTemplates()).find(row => /^EN-SS-FO-EG$/.test(row.code));
  await replaceQuoteTemplate({
    targetNo: original.no, targetCode: original.code,
    service: "Flexi Grout – Shower Floor", scope: "Remove and replace with Flexi Grout.", price: 520,
  }, "groutncaulk");
  const groutCaulk = (await getAllQuoteTemplates("groutncaulk")).find(row => row.no === original.no);
  const groutix = (await getAllQuoteTemplates()).find(row => row.no === original.no);
  assert.equal(groutCaulk.price, 520);
  assert.equal(groutCaulk.service, "Flexi Grout – Shower Floor");
  assert.equal(groutix.price, original.price);
  assert.equal(groutix.service, original.service);
});

test("Grout & Caulk communications omit Groutix EFT details and preserve signed portal links", () => {
  const { prepareCustomerSms } = loadTs("lib/smsMessage.ts");
  const { renderEmailTemplate, renderEmailHtml, EMAIL_TEMPLATES } = loadTs("lib/emailTemplates.ts");
  const link = "https://groutix.com/q/quote-ref?t=test-token";
  const message = prepareCustomerSms("Groutix: Your quote is ready: " + link, {}, "groutncaulk");
  assert.match(message, /^Grout & Caulk:/);
  assert.ok(message.includes(link));
  assert.match(message, /info@groutncaulk\.com.*7023 8096/);
  const payment = EMAIL_TEMPLATES.find(template => template.id === "invoice_reminder");
  const caulk = renderEmailTemplate(payment, { leadBrand: "groutncaulk" });
  assert.match(caulk.body, /use the payment details on your Grout & Caulk invoice/);
  assert.doesNotMatch(caulk.body, /063-000|Commonwealth Bank|Groutix/i);
  assert.match(renderEmailTemplate(payment, {}).body, /063-000/);
  const preview = renderEmailHtml(payment, { leadBrand: "groutncaulk" }, "/new_logo.jpeg");
  assert.match(preview.html, /src="\/grout-and-caulk-wordmark\.png"/);
  assert.doesNotMatch(preview.html, /new_logo\.jpeg|groutix/i);
});

test("Grout & Caulk quote, invoice and receipt use the correct logo, contacts and payment defaults", async () => {
  const drawn = [];
  const images = [];
  const record = async () => {
    const doc = await pdf.PDFDocument.create();
    const addPage = doc.addPage.bind(doc);
    doc.addPage = size => {
      const page = addPage(size && Array.from(size));
      const draw = page.drawText.bind(page);
      const drawImage = page.drawImage.bind(page);
      const drawLine = page.drawLine.bind(page);
      page.drawText = (text, options) => { drawn.push(text); return draw(text, options); };
      page.drawImage = (image, options) => { images.push([image.width, image.height]); return drawImage(image, options); };
      page.drawLine = options => drawLine({ ...options, start: { ...options.start }, end: { ...options.end } });
      return page;
    };
    return doc;
  };
  const overrides = {
    "pdf-lib": { ...pdf, PDFDocument: { create: record } },
    "./settings": {
      getSiteSettings: async () => { throw new Error("Expected brand-specific logo lookup"); },
      getLogoFilePath: settings => "public/" + settings.logoFile,
      isLogoPng: settings => settings.logoFile.endsWith(".png"),
    },
  };
  const { buildQuotePdfBase64 } = loadTs("lib/quotePdf.ts", overrides, { Uint8Array });
  const { buildPaymentReceiptPdf } = loadTs("lib/paymentReceiptPdf.ts", overrides, { Uint8Array });
  const { invoiceDraftForLead } = loadTs("lib/invoiceDraft.ts");
  const leadBrand = "groutncaulk";
  assert.equal(invoiceDraftForLead({ id: "customer", leadBrand }).accountNumber, "");
  const details = {
    leadBrand, quoteNumber: "TEST-1", date: "13 Dec 2026", customerName: "Test Customer",
    items: [{ service: "Silicone replacement", price: 110 }], subtotal: 100, gst: 10, total: 110,
  };
  await buildQuotePdfBase64(details);
  assert.ok(images.length > 0);
  const quoteImages = images.length;
  await buildQuotePdfBase64({ ...details, docType: "invoice" });
  assert.equal(images.length, quoteImages + 1);
  await buildPaymentReceiptPdf({
    number: "RECEIPT-1", receivedAt: "2026-12-13T12:00:00Z", invoiceNumber: "TEST-1",
    customerName: "Test Customer", address: "10 Test Road", total: 110,
  }, leadBrand);
  const text = drawn.join("\n");
  assert.equal(images.length, quoteImages + 2);
  assert.ok(images.every(([width, height]) => width === 585 && height === 132));
  assert.match(text, /Curing time[\s\S]*4 days for Flexi Grout/);
  assert.doesNotMatch(text, /Epoxy Grout|Polymer Grout/i);
  assert.match(text, /ABN: 52 687 415 005/);
  assert.match(text, /https:\/\/groutncaulk\.com\/terms/);
  assert.doesNotMatch(text, /groutix|8094|013442|669909988/i);
  assert.equal(text.match(/info@groutncaulk\.com/g)?.length >= 3, true);
});

test("SMTP_PASSWORD enables the Grout & Caulk sender without changing Groutix credentials", async () => {
  const env = {
    SMTP_USER: "info@groutix.com",
    SMTP_PASS: "groutix-fixture",
    SMTP_PASSWORD: "grout-caulk-fixture",
  };
  const transports = [];
  const messages = [];
  const { isEmailConfigured, sendEmail } = loadTs("lib/email.ts", {
    nodemailer: { createTransport(options) {
      transports.push(options);
      return { sendMail: async message => messages.push(message) };
    } },
  }, { process: { env } });
  const input = { toEmail: "customer@example.test", subject: "Quote", html: '<img src="/grout-and-caulk-wordmark.png">' };
  assert.equal(isEmailConfigured("groutncaulk"), true);
  await sendEmail({ ...input, leadBrand: "groutncaulk" });
  await sendEmail(input);
  assert.equal(transports[0].host, "mail.spacemail.com");
  assert.equal(transports[0].auth.user, "info@groutncaulk.com");
  assert.equal(transports[0].auth.pass, "grout-caulk-fixture");
  assert.match(messages[0].from, /<info@groutncaulk\.com>/);
  assert.equal(transports[1].auth.pass, "groutix-fixture");

  env.GROUTNCAULK_SMTP_USER = "mailbox@example.test";
  env.GROUTNCAULK_SMTP_PASS = "brand-specific-fixture";
  const { getGroutCaulkMailAuth } = loadTs("lib/groutCaulkMailAuth.ts", {}, { process: { env } });
  assert.equal(getGroutCaulkMailAuth().user, "mailbox@example.test");
  assert.equal(getGroutCaulkMailAuth().pass, "brand-specific-fixture");
});
