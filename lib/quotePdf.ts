import { brandCustomerCopy, getLeadBrand, GROUT_CAULK_CURING_NOTICE, type LeadBrand } from "@/lib/leadBrand";
import { flexiGroutItem, flexiGroutText } from "@/lib/flexiGrout";
import { invoiceAccountNumber } from "./invoicePayment";
// Server-side quotation PDF builder (pdf-lib — pure JS, safe on serverless).
// Produces the official branded Groutix A4 quote with customer details,
// job description, itemized pricing table, full 20-clause terms & conditions,
// and customer signature block.

import fs from "fs";
import { quoteUnitPriceExGst } from "./quotePricing";
import path from "path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { GROUTIX_QUOTE_TERMS } from "./serviceTemplates";
import { isQuoteScopeHeading } from "./quoteScope";
import { getSiteSettings, getLogoFilePath, isLogoPng } from "./settings";

export interface QuotePdfItem {
  service?: string;
  description?: string;
  scope?: string;
  price?: number;
  qty?: number;
}

export interface QuotePdfInput {
  leadBrand?: LeadBrand;
  quoteNumber: string;
  date: string;
  customerName?: string;
  address?: string;
  phone?: string;
  email?: string;
  jobDescription?: string; // «job.work_done_description»
  items: QuotePdfItem[];
  subtotal: number;
  gst: number;
  total: number;
  taxMode?: "inclusive" | "exclusive" | "none";
  taxRate?: number;
  taxName?: string; // e.g. "GST (10%)"
  specialNotes?: string;
  terms?: string;
  businessPhone?: string;
  // Document type controls the heading/labels so the same branded layout can
  // render a quotation, tax invoice, or Scope of Work (pricing-free for technicians). Defaults to "quote".
  docType?: "quote" | "invoice" | "scope";
  // Optional status line (e.g. "PAID" / "UNPAID") shown under the total.
  statusLabel?: string;
  customerSignatureImage?: string; // base64 / data URL for «image_customer_signature»
  customerSignedAt?: string;
  // Invoice-specific fields (matching official Groutix Tax Invoice layout)
  businessEmail?: string;
  businessAddress?: string;
  amountPaid?: number;
  balanceDue?: number;
  dueDate?: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  bsb?: string;
}

/** Derive subtotal / GST / total from quote items and the tax mode. */
export function computeQuoteTotals(
  items: QuotePdfItem[],
  mode: string | undefined,
  rate: number,
  quoteAmount?: number
): { subtotal: number; gst: number; total: number } {
  if (!items.length && typeof quoteAmount === "number" && Number.isFinite(quoteAmount) && quoteAmount >= 0) {
    const total = quoteAmount;
    const subtotal = mode === "none" ? total : total / (1 + rate / 100);
    return { subtotal, gst: total - subtotal, total };
  }
  const rawSub = items.reduce((a, x) => a + Number(x.price || 0) * Number(x.qty || 1), 0);
  const effectiveMode = (mode === "inclusive" || mode === "none") ? mode : "exclusive";
  if (effectiveMode === "exclusive") {
    const gst = rawSub * (rate / 100);
    const total = Math.round(rawSub + gst);
    return { subtotal: rawSub, gst, total };
  }
  if (effectiveMode === "none") {
    return { subtotal: rawSub, gst: 0, total: Math.round(rawSub) };
  }
  // inclusive: entered prices already contain GST.
  const total = Math.round(quoteAmount || rawSub);
  const subtotal = total / (1 + rate / 100);
  return { subtotal, gst: total - subtotal, total };
}

const BRAND = rgb(0, 0.122, 0.592); // #001f97
const INK = rgb(0.06, 0.09, 0.16);
const MUTED = rgb(0.38, 0.43, 0.51);
const LINE = rgb(0.88, 0.90, 0.93);

const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 48;

function money(n: number): string {
  const val = Number.isFinite(n) ? n : 0;
  if (val < 0) return `-$${Math.abs(val).toFixed(2)}`;
  return `$${val.toFixed(2)}`;
}

/** Sanitize unicode characters and formatting markup that fail StandardFonts (WinAnsiEncoding). */
function cleanPdfText(str: string): string {
  if (!str) return "";
  return str
    .replace(/<\/?(?:u|b|i|strong|em|p|div|span)[^>]*>/gi, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/[\u2000-\u200B\u202F\u205F\u3000]/g, " ")
    .replace(/[\uFEFF]/g, "")
    .replace(/[^\x00-\xFF]/g, (ch) => {
      if (ch === "—" || ch === "–") return "-";
      if (ch === "“" || ch === "”") return '"';
      if (ch === "‘" || ch === "’") return "'";
      if (ch === "…" || ch === "…") return "...";
      if (ch === "•") return "*";
      return "";
    });
}

/** Word-wrap text into lines for a given font, size and max width while preserving explicit line breaks. */
function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const rawLines = String(text || "").split(/\r?\n/);
  const result: string[] = [];
  for (const rawLine of rawLines) {
    const trimmed = cleanPdfText(rawLine).trim();
    if (!trimmed) {
      result.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let cur = "";
    for (const w of words) {
      // A URL or an unbroken pasted word must also stay inside its column.
      if (font.widthOfTextAtSize(w, size) > maxWidth) {
        if (cur) result.push(cur);
        cur = "";
        for (const char of w) {
          if (cur && font.widthOfTextAtSize(cur + char, size) > maxWidth) {
            result.push(cur);
            cur = "";
          }
          cur += char;
        }
        continue;
      }
      const candidate = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && cur) {
        result.push(cur);
        cur = w;
      } else {
        cur = candidate;
      }
    }
    if (cur) result.push(cur);
  }
  return result.length ? result : [""];
}

/** Match the quote preview: section headings and work bullets with hanging indentation. */
function wrapScopeLines(text: string, font: PDFFont, size: number, maxWidth: number) {
  const indent = 8;
  return String(text || "").split(/\r?\n/).filter((line) => line.trim()).flatMap((line) => {
    const content = line.trim().replace(/^(?:[•*\-✓]|o)\s+/, "");
    const heading = isQuoteScopeHeading(content);
    return wrapLines(content, font, size, maxWidth - (heading ? 0 : indent)).filter(Boolean)
      .map((text, index) => ({ text, bullet: !heading && index === 0, indent: heading ? 0 : indent, heading }));
  });
}

export async function buildQuotePdfBase64(input: QuotePdfInput): Promise<string> {
  if (input.leadBrand === "groutncaulk") {
    input = {
      ...input,
      items: input.items.map(flexiGroutItem),
      jobDescription: input.jobDescription && flexiGroutText(input.jobDescription),
      specialNotes: input.specialNotes && flexiGroutText(input.specialNotes),
    };
  }
  if (input.docType === "invoice") {
    return buildInvoicePdfBase64(input);
  }

  const brand = getLeadBrand(input.leadBrand);
  const groutCaulk = input.leadBrand === "groutncaulk";
  const doc = await PDFDocument.create();
  doc.setTitle(`${brand.name} Quotation ${input.quoteNumber}`);
  doc.setProducer(brand.name + " CRM");

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const GOLD = rgb(0.85, 0.72, 0.28);
  const INK = rgb(0.1, 0.1, 0.1);
  const MUTED = rgb(0.38, 0.42, 0.48);
  const LINE = rgb(0.88, 0.9, 0.93);
  const BRAND = rgb(0, 0.122, 0.592);

  const contentW = A4.w - MARGIN * 2;
  const bottomLimit = 55;

  let logoImg: any = null;
  try {
    const logoSettings = groutCaulk ? { logoFile: brand.logo.slice(1) } : await getSiteSettings();
    const logoPath = getLogoFilePath(logoSettings);
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      logoImg = isLogoPng(logoSettings)
        ? await doc.embedPng(logoBytes)
        : await doc.embedJpg(logoBytes);
    }
  } catch {
    // fallback if logo unavailable
  }

  // Draw official Groutix header on every page: Logo on left, right-aligned contact, Quote in gold, ACN, Quote # & Date on right
  const drawQuoteHeader = (targetPage: any) => {
    // 1. Logo (Top-Left)
    if (logoImg) {
      const drawH = 46;
      const drawW = (logoImg.width / logoImg.height) * drawH;
      targetPage.drawImage(logoImg, {
        x: MARGIN,
        y: A4.h - MARGIN - drawH + 4,
        width: drawW,
        height: drawH,
      });
    } else {
      targetPage.drawText(brand.name.toUpperCase(), {
        x: MARGIN,
        y: A4.h - MARGIN - 20,
        size: 24,
        font: bold,
        color: BRAND,
      });
    }

    // 2. Right-aligned header column
    const rightX = A4.w - MARGIN;
    let ry = A4.h - MARGIN;

    const drawR = (str: string, f: PDFFont, sz: number, clr: any) => {
      const cleaned = cleanPdfText(str);
      const w = f.widthOfTextAtSize(cleaned, sz);
      targetPage.drawText(cleaned, {
        x: rightX - w,
        y: ry,
        size: sz,
        font: f,
        color: clr,
      });
    };

    const addrLines = input.businessAddress
      ? input.businessAddress.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
      : groutCaulk ? [brand.address] : ["Melbourne", "VIC"];
    for (const line of addrLines) {
      drawR(line, font, 9, INK);
      ry -= 12;
    }
    drawR(input.businessPhone || brand.phone, font, 9, INK);
    ry -= 12;
    drawR(input.businessEmail || brand.email, font, 9, INK);
    ry -= 18;

    if (input.docType === "scope") {
      drawR("Scope of Work", bold, 12, GOLD);
      ry -= 14;
      drawR(brand.registration, bold, 9, INK);
      ry -= 20;
      drawR(`Job # ${input.quoteNumber}`, font, 9, INK);
    } else {
      drawR(input.docType === "invoice" ? "Tax Invoice" : "Quote", bold, 12, GOLD);
      ry -= 14;
      drawR(brand.registration, bold, 9, INK);
      ry -= 20;
      drawR(`${input.docType === "invoice" ? "Invoice" : "Quote"} # ${input.quoteNumber}`, font, 9, INK);
    }
    ry -= 14;
    const displayDate = input.date || new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "long", year: "numeric" });
    drawR(displayDate, font, 9, INK);
  };

  // Draw centered «final_note» and fixed footer at the bottom of the page
  const drawQuoteFooter = (targetPage: any) => {
    // 1. Fixed Footer
    const fixedText = brandCustomerCopy("Thank you for choosing Groutix. Stay Sealed. Stay Smiling.", input.leadBrand);
    const fixedSz = 9;
    const fixedW = font.widthOfTextAtSize(fixedText, fixedSz);
    targetPage.drawText(fixedText, {
      x: (A4.w - fixedW) / 2,
      y: 20,
      size: fixedSz,
      font,
      color: INK,
    });

  };

  // ── PAGE 1: Quotation / Scope Details & Itemized Table ──
  let page1 = doc.addPage([A4.w, A4.h]);
  drawQuoteHeader(page1);
  drawQuoteFooter(page1);

  let y = 600;
  const newQuotePage = () => {
    page1 = doc.addPage([A4.w, A4.h]);
    drawQuoteHeader(page1);
    drawQuoteFooter(page1);
    y = 635;
  };
  const ensureQuoteRoom = (needed: number) => {
    if (y - needed < bottomLimit) newQuotePage();
  };

  const rightTextOnPage = (
    p: any,
    s: string,
    rx: number,
    yy: number,
    f: PDFFont,
    sz: number,
    clr: any = INK
  ) => {
    const cleaned = cleanPdfText(s);
    const w = f.widthOfTextAtSize(cleaned, sz);
    p.drawText(cleaned, { x: rx - w, y: yy, size: sz, font: f, color: clr });
  };

  // 1. Customer Details / Billing Address («job.instantpost_billing_address»)
  if (input.customerName) {
    for (const line of wrapLines(input.customerName, font, 10, contentW)) {
      ensureQuoteRoom(13);
      page1.drawText(line, { x: MARGIN, y, size: 10, font, color: INK });
      y -= 13;
    }
  }
  if (input.address) {
    const addrLines = wrapLines(input.address, font, 10, contentW / 2);
    for (const ln of addrLines) {
      ensureQuoteRoom(13);
      page1.drawText(cleanPdfText(ln), { x: MARGIN, y, size: 10, font, color: INK });
      y -= 13;
    }
  }
  const contactParts: string[] = [];
  if (input.phone) contactParts.push(input.phone);
  if (input.email) contactParts.push(input.email);
  if (contactParts.length > 0) {
    for (const line of wrapLines(contactParts.join("   *   "), font, 9, contentW)) {
      ensureQuoteRoom(13);
      page1.drawText(line, { x: MARGIN, y, size: 9, font, color: MUTED });
      y -= 13;
    }
  }
  y -= 10;

  // 2. JOB DESCRIPTION — heading only; full scope detail is shown per-row in the table below.
  // Prefer item service titles so we never repeat the bullet list that appears in the table.
  const jobDescHeadings: string[] = input.items.length > 0
    ? input.items.map((it) => (it.service || it.description || "").trim()).filter(Boolean)
    : (input.jobDescription || "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !/^[•*\-o]\s/.test(l))
        .slice(0, 3);

  if (jobDescHeadings.length > 0) {
    ensureQuoteRoom(26);
    page1.drawText("JOB DESCRIPTION:", { x: MARGIN, y, size: 9.5, font: bold, color: INK });
    y -= 13;
    for (const heading of jobDescHeadings) {
      const descLines = wrapLines(heading, font, 8.5, contentW);
      for (const ln of descLines) {
        ensureQuoteRoom(11);
        if (ln === "") {
          y -= 4;
        } else {
          page1.drawText(cleanPdfText(ln), { x: MARGIN, y, size: 8.5, font, color: INK });
          y -= 11;
        }
      }
    }
    y -= 14;
  }

  const isScopeDoc = input.docType === "scope";

  // 3. Items Table
  const colDescX = MARGIN + 8;
  const colQtyRight = isScopeDoc ? A4.w - MARGIN - 8 : A4.w - MARGIN - 170;
  const colPriceRight = A4.w - MARGIN - 85;
  const colAmountRight = A4.w - MARGIN - 8;

  const drawItemsHeader = () => {
    page1.drawText("DESCRIPTION", { x: colDescX, y: y - 11, size: 8.5, font: bold, color: INK });
    rightTextOnPage(page1, "QTY", colQtyRight, y - 11, bold, 8.5);
    if (!isScopeDoc) {
      const showExGst = input.taxMode && input.taxMode !== "none";
      rightTextOnPage(page1, "UNIT PRICE", colPriceRight, y - (showExGst ? 8 : 11), bold, 8.5);
      rightTextOnPage(page1, "TOTAL PRICE", colAmountRight, y - (showExGst ? 8 : 11), bold, 8.5);
      if (showExGst) {
        rightTextOnPage(page1, "(EX GST)", colPriceRight, y - 17, font, 6.5);
        rightTextOnPage(page1, "(EX GST)", colAmountRight, y - 17, font, 6.5);
      }
    }
    y -= 22;
  };

  const newItemsPage = () => {
    newQuotePage();
    drawItemsHeader();
  };

  const items = input.items.length
    ? input.items
    : [{ service: "Regrouting & waterproof resealing", price: input.subtotal, qty: 1 }];

  const normalizeTitle = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

  for (const [itemIndex, it] of items.entries()) {
    const title = (it.service || it.description || "").trim();
    const label = cleanPdfText(title).trim() || "Regrouting & waterproof resealing";
    const descMaxWidth = isScopeDoc ? colQtyRight - colDescX - 35 : colQtyRight - colDescX - 15;
    const descLines = wrapLines(label, bold, 9, descMaxWidth).filter(Boolean);

    const titleKey = normalizeTitle(title);
    const rawScope = [it.scope?.trim(), it.description?.trim()]
      .find(text => text && normalizeTitle(text) !== titleKey);
    const scopeLines = rawScope
      ? wrapScopeLines(rawScope, font, 7.5, descMaxWidth)
      : [];

    const qty = Number(it.qty || 1);
    const price = input.items.length ? quoteUnitPriceExGst(it.price, input.taxMode, input.taxRate ?? 10) : Number(it.price || 0);
    const amount = price * qty;

    const lines = [
      ...descLines.map((text) => ({ text, size: 9, height: 11, font: bold, indent: 0, bullet: false, heading: false, title: true })),
      ...scopeLines.map((line) => ({ ...line, size: 7.5, height: 9.5, font: line.heading ? bold : font, title: false })),
    ];
    const rowTopPadding = 13;
    const rowBottomPadding = 4;
    const rowH = rowTopPadding + lines.reduce((height, line) => height + line.height, 0) + rowBottomPadding;
    const neededAtLine = (index: number): number => {
      const line = lines[index];
      if (line.title) {
        let end = index;
        let height = rowBottomPadding;
        while (end < lines.length && (lines[end].title || lines[end].heading)) {
          height += lines[end++].height;
        }
        height += lines[end]?.height ?? 0;
        // Exceptionally long titles can themselves span more than one page.
        if (height <= 635 - 22 - rowTopPadding - bottomLimit) return height;
      }
      const next = lines[index + 1];
      // A title or section heading must not be stranded at the foot of a page.
      const followingHeight = next && (line.title || line.heading)
        ? next.height + (next.heading ? (lines[index + 2]?.height ?? 0) : 0)
        : 0;
      return line.height + followingHeight + rowBottomPadding;
    };
    // Only compact rows stay together. Long rows use the remaining page space,
    // even when the complete row would fit on a fresh page.
    const startHeight = rowH <= 72 ? rowH : rowTopPadding + neededAtLine(0);
    if (itemIndex === 0) {
      ensureQuoteRoom(22 + startHeight);
      drawItemsHeader();
    } else if (y - startHeight < bottomLimit) {
      newItemsPage();
    }
    let firstLine = true;
    y -= rowTopPadding;
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      if (y - neededAtLine(index) < bottomLimit) {
        newItemsPage();
        y -= rowTopPadding;
      }
      if (firstLine) {
        rightTextOnPage(page1, qty > 0 ? String(qty) : "1", colQtyRight, y, font, 9);
        if (!isScopeDoc) {
          rightTextOnPage(page1, money(price), colPriceRight, y, font, 9);
          rightTextOnPage(page1, money(amount), colAmountRight, y, bold, 9);
        }
        firstLine = false;
      }
      if (line.bullet) {
        page1.drawCircle({ x: colDescX + 2, y: y + 2.5, size: 1.2, color: INK });
      }
      page1.drawText(line.text, { x: colDescX + line.indent, y, size: line.size, font: line.font, color: INK });
      y -= line.height;
    }
    y -= rowBottomPadding;

    page1.drawLine({
      start: { x: MARGIN, y },
      end: { x: A4.w - MARGIN, y },
      thickness: 0.5,
      color: LINE,
    });
  }

  // Keep the curing notice compact and together beneath the quotation's scope.
  const isQuote = !input.docType || input.docType === "quote";
  if (isQuote && groutCaulk) {
    const height = 56;
    ensureQuoteRoom(height + 12);
    y -= 6;
    const teal = rgb(0.063, 0.239, 0.227);
    page1.drawRectangle({ x: MARGIN, y: y - height, width: contentW, height, borderWidth: 0.75, borderColor: teal });
    page1.drawText("Curing time", { x: MARGIN + 12, y: y - 17, size: 10, font: bold, color: teal });
    GROUT_CAULK_CURING_NOTICE.forEach((line, index) => {
      page1.drawText(line, { x: MARGIN + 12, y: y - 32 - index * 12, size: 9, font, color: INK });
    });
    y -= height + 6;
  } else if (isQuote) {
    const notice = await doc.embedJpg(fs.readFileSync(path.join(process.cwd(), "public/groutix-curing-time.jpeg")));
    const width = Math.min(360, contentW);
    const height = width * notice.height / notice.width;
    ensureQuoteRoom(height + 12);
    y -= 6;
    page1.drawImage(notice, { x: MARGIN, y: y - height, width, height });
    // Match the preview: cover the stacked artwork logo and use our original wordmark.
    const noticeLogo = await doc.embedJpg(fs.readFileSync(path.join(process.cwd(), "public/new_logo.jpeg")));
    const scale = width / notice.width;
    page1.drawRectangle({
      x: MARGIN + 14 * scale, y: y - 397 * scale,
      width: 280 * scale, height: 252 * scale, color: rgb(1, 1, 1),
    });
    const logoWidth = 280 * scale;
    const logoHeight = logoWidth * noticeLogo.height / noticeLogo.width;
    page1.drawImage(noticeLogo, {
      x: MARGIN + 14 * scale, y: y - 271 * scale - logoHeight / 2,
      width: logoWidth, height: logoHeight,
    });
    y -= height + 6;
  }

  // 4. Financial Summary (only if not a Scope of Work doc)
  if (!isScopeDoc) {
    ensureQuoteRoom(input.statusLabel ? 80 : 65);
    y -= 20;
    rightTextOnPage(page1, `SUBTOTAL:   ${money(input.subtotal)}`, colAmountRight, y, font, 9.5);
    y -= 14;
    const taxLabel = input.taxName || "GST (10%):";
    rightTextOnPage(page1, `${taxLabel}   ${money(input.gst)}`, colAmountRight, y, font, 9.5);
    y -= 16;
    rightTextOnPage(page1, `TOTAL:   ${money(input.total)}`, colAmountRight, y, bold, 10.5);

    if (input.statusLabel) {
      y -= 15;
      const paid = /paid/i.test(input.statusLabel) && !/unpaid/i.test(input.statusLabel);
      rightTextOnPage(
        page1,
        `Status:  ${input.statusLabel.toUpperCase()}`,
        colAmountRight,
        y,
        bold,
        9.5,
        paid ? rgb(0.09, 0.6, 0.35) : rgb(0.86, 0.15, 0.15)
      );
    }
  }

  // ── PAGES 2+: Full Text of All 20 Terms & Conditions Across Pages ──
  const termsContent = (
    groutCaulk ? "Grout & Caulk terms and conditions\n" + brand.termsUrl :
      input.terms && input.terms.length > 500 ? input.terms : GROUTIX_QUOTE_TERMS
  ).trim();

  if (termsContent) {
    let curPage = doc.addPage([A4.w, A4.h]);
    drawQuoteHeader(curPage);
    drawQuoteFooter(curPage);

    let ty = 635;

    const newTermsPage = () => {
      curPage = doc.addPage([A4.w, A4.h]);
      drawQuoteHeader(curPage);
      drawQuoteFooter(curPage);
      ty = 635;
    };

    const termLines = termsContent.split(/\r?\n/);
    for (let i = 0; i < termLines.length; i++) {
      const raw = termLines[i].trim();
      if (!raw) continue;

      // Skip signature placeholders from the raw string as we render the signature block explicitly at the end
      if (
        /^I have read and agree/i.test(raw) ||
        /^\.{5,}/.test(raw) ||
        /^…{5,}/.test(raw) ||
        /^Customer Signature/i.test(raw)
      ) {
        continue;
      }

      const isMainTitle = /^(Groutix|Grout & Caulk) terms and conditions/i.test(raw);
      const isClauseHeading = /^\d{1,2}\s+[A-Za-z]/.test(raw);

      const f = isMainTitle || isClauseHeading ? bold : font;
      const sz = isMainTitle ? 12 : isClauseHeading ? 9.8 : 9.1;
      const lh = isMainTitle ? 16 : isClauseHeading ? 13.5 : 12.3;

      if (isClauseHeading) {
        ty -= 7;
      }

      const wrapped = wrapLines(raw, f, sz, contentW);
      if ((isMainTitle || isClauseHeading) && ty - wrapped.length * lh - 2 * 12.3 < bottomLimit) {
        newTermsPage();
      }
      for (const w of wrapped) {
        if (ty - lh < bottomLimit) {
          newTermsPage();
        }
        curPage.drawText(cleanPdfText(w), {
          x: MARGIN,
          y: ty,
          size: sz,
          font: f,
          color: INK,
        });
        ty -= lh;
      }
      ty -= 3.5;
    }

    // Measure the signature before reserving space, including its date/caption.
    // Constrain both dimensions so tall uploads cannot run through the footer.
    let signature: { image: Awaited<ReturnType<typeof doc.embedPng>>; width: number; height: number } | undefined;
    if (input.customerSignatureImage) {
      try {
        const raw = input.customerSignatureImage.trim();
        const base64Data = raw.replace(/^data:image\/\w+;base64,/, "");
        const imgBytes = Uint8Array.from(Buffer.from(base64Data, "base64"));
        const image = /^data:image\/jpe?g/i.test(raw) ? await doc.embedJpg(imgBytes) : await doc.embedPng(imgBytes);
        const scale = Math.min(0.35, 160 / image.width, 60 / image.height);
        signature = { image, width: image.width * scale, height: image.height * scale };
      } catch (e) {
        console.warn("Could not embed signature image in quote PDF:", e);
      }
    }
    const sigNeeded = 14 + 20 + (signature ? signature.height + 6 : 0) + 12
      + (input.customerSignedAt ? 10 + (signature ? 9 : 0) : 0) + 9;
    if (ty - sigNeeded < bottomLimit) {
      newTermsPage();
    }

    ty -= 14;
    curPage.drawText("I have read and agree to the terms and conditions.", {
      x: MARGIN,
      y: ty,
      size: 9,
      font,
      color: INK,
    });
    ty -= 20;

    if (signature) {
      curPage.drawImage(signature.image, {
        x: MARGIN,
        y: ty - signature.height,
        width: signature.width,
        height: signature.height,
      });
      ty -= signature.height + 6;
    }

    curPage.drawText("………………………………………………..", {
      x: MARGIN,
      y: ty,
      size: 9,
      font,
      color: INK,
    });
    ty -= 12;
    curPage.drawText("Customer Signature", {
      x: MARGIN,
      y: ty,
      size: 9,
      font,
      color: INK,
    });
    if (input.customerSignedAt) {
      ty -= 10;
      curPage.drawText(`Date: ${input.customerSignedAt}`, {
        x: MARGIN,
        y: ty,
        size: 8,
        font,
        color: MUTED,
      });
      if (signature) {
        ty -= 9;
        curPage.drawText("Digitally accepted & signed online via " + brand.name + " Secure Portal", {
          x: MARGIN,
          y: ty,
          size: 7,
          font,
          color: MUTED,
        });
      }
    }
  }

  const bytes = await doc.save();
  return Buffer.from(bytes).toString("base64");
}

/**
 * Builds the official Groutix Tax Invoice PDF matching the specific two-page
 * invoice layout with prominent Groutix logo, amber headings, itemized table,
 * balance due breakdown, coral-bordered deposit payment info box, terms link,
 * and service warranty link on page 2.
 */
export async function buildInvoicePdfBase64(input: QuotePdfInput): Promise<string> {
  const brand = getLeadBrand(input.leadBrand);
  const groutCaulk = input.leadBrand === "groutncaulk";
  const doc = await PDFDocument.create();
  const invoiceNumber = input.quoteNumber || "INV-0001";
  doc.setTitle(`${brand.name} Tax Invoice ${invoiceNumber}`);
  doc.setProducer(brand.name + " CRM");

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const GOLD = rgb(0.93, 0.67, 0.12);
  const INK = rgb(0.10, 0.10, 0.10);
  const MUTED = rgb(0.40, 0.43, 0.48);
  const LINE = rgb(0.85, 0.86, 0.88);
  const BLUE_TITLE = rgb(0.12, 0.29, 0.52);
  const LINK_BLUE = rgb(0.10, 0.36, 0.78);
  const CORAL_BORDER = rgb(0.82, 0.38, 0.38);

  let page = doc.addPage([A4.w, A4.h]);
  const contentW = A4.w - MARGIN * 2;
  let y = A4.h - 45;

  const drawInvoiceFooter = (targetPage: any) => {
    const noteText = brandCustomerCopy("Thank you for choosing Groutix. Stay Sealed. Stay Smiling.", input.leadBrand);
    const cleaned = cleanPdfText(noteText);
    const sz = 9;
    const w = font.widthOfTextAtSize(cleaned, sz);
    targetPage.drawText(cleaned, { x: (A4.w - w) / 2, y: 35, size: sz, font, color: INK });
  };
  drawInvoiceFooter(page);

  const text = (
    s: string,
    x: number,
    yy: number,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}
  ) => {
    const cleaned = cleanPdfText(s);
    page.drawText(cleaned, {
      x,
      y: yy,
      size: opts.size ?? 9,
      font: opts.font ?? font,
      color: opts.color ?? INK,
    });
  };

  const rightText = (
    s: string,
    rightX: number,
    yy: number,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}
  ) => {
    const cleaned = cleanPdfText(s);
    const f = opts.font ?? font;
    const size = opts.size ?? 9;
    text(cleaned, rightX - f.widthOfTextAtSize(cleaned, size), yy, opts);
  };

  const ensureRoom = (needed: number) => {
    if (y - needed < MARGIN + 20) {
      page = doc.addPage([A4.w, A4.h]);
      drawInvoiceFooter(page);
      y = A4.h - 45;
    }
  };

  // 1. Logo (Top-Left)
  let logoDrawn = false;
  try {
    const logoSettings2 = groutCaulk ? { logoFile: brand.logo.slice(1) } : await getSiteSettings();
    const logoPath = getLogoFilePath(logoSettings2);
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      const logoImg = isLogoPng(logoSettings2) ? await doc.embedPng(logoBytes) : await doc.embedJpg(logoBytes);
      const drawH = 46;
      const drawW = (logoImg.width / logoImg.height) * drawH;
      page.drawImage(logoImg, {
        x: MARGIN,
        y: y - drawH,
        width: drawW,
        height: drawH,
      });
      logoDrawn = true;
    }
  } catch {
    // fallback to text brand
  }

  if (!logoDrawn) {
    text(brand.name.toUpperCase(), MARGIN, y - 10, { font: bold, size: 24, color: BRAND });
  }

  // 2. Top-Right Header Column — right-aligned, matching quote PDF style
  const invoiceRightX = A4.w - MARGIN;
  let ry = y;

  const drawR = (str: string, f: PDFFont, sz: number, clr: ReturnType<typeof rgb>) => {
    const cleaned = cleanPdfText(str);
    const w = f.widthOfTextAtSize(cleaned, sz);
    page.drawText(cleaned, { x: invoiceRightX - w, y: ry, size: sz, font: f, color: clr });
  };

  const bizLines = input.businessAddress
    ? input.businessAddress.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    : groutCaulk ? [brand.address] : ["Melbourne", "VIC"];
  for (const bl of bizLines) {
    drawR(bl, font, 9, INK);
    ry -= 12;
  }
  drawR(input.businessPhone || brand.phone, font, 9, INK);
  ry -= 12;
  drawR(input.businessEmail || brand.email, font, 9, INK);
  ry -= 18;

  drawR("Tax Invoice", bold, 12, GOLD);
  ry -= 14;
  drawR(brand.registration, bold, 9, INK);
  ry -= 20;
  drawR(`Invoice # ${invoiceNumber}`, font, 9, INK);
  ry -= 14;
  const displayDate = input.date || new Date().toLocaleDateString("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "long", year: "numeric" });
  drawR(displayDate, font, 9, INK);

  // Move below header
  y = Math.min(y - 70, ry - 30);

  // 3. Billing Address (Customer details on bottom left of header)
  if (input.customerName) {
    text(input.customerName, MARGIN, y, { size: 10, color: INK });
    y -= 13;
  }
  if (input.address) {
    const addrLines = wrapLines(input.address, font, 10, contentW - 160);
    for (const ln of addrLines) {
      if (ln) {
        text(ln, MARGIN, y, { size: 10, color: INK });
        y -= 13;
      }
    }
  }
  const contactPieces: string[] = [];
  if (input.phone) contactPieces.push(input.phone);
  if (input.email) contactPieces.push(input.email);
  if (contactPieces.length > 0) {
    text(contactPieces.join("   *   "), MARGIN, y, { size: 9, color: MUTED });
    y -= 13;
  }
  y -= 10;

  // 4. WORK COMPLETED («job.work_done_description»)
  const items = input.items && input.items.length
    ? input.items
    : [{ service: "Regrouting & waterproof resealing", price: input.total, qty: 1 }];

  const jobDesc = (
    input.jobDescription ||
    (items[0]?.scope || items[0]?.description || items[0]?.service || "Regrouting, tile restoration and shower sealing.")
  ).trim();

  ensureRoom(40);
  text("WORK COMPLETED", MARGIN, y, { font: bold, size: 10.5, color: GOLD });
  y -= 13;
  const descLines = wrapLines(jobDesc, font, 8.5, contentW);
  for (const ln of descLines) {
    ensureRoom(12);
    if (ln === "") {
      y -= 4;
    } else {
      text(ln, MARGIN, y, { size: 8.5, color: INK });
      y -= 11;
    }
  }
  y -= 10;

  // 5. Items Table (DESCRIPTION | QUANTITY | PRICE | TOTAL)
  const colDescX = MARGIN;
  const colQtyRight = 370;
  const colPriceRight = 455;
  const colTotalRight = A4.w - MARGIN;

  ensureRoom(35);
  text("DESCRIPTION", colDescX, y, { font: bold, size: 9.5, color: GOLD });
  rightText("QUANTITY", colQtyRight, y, { font: bold, size: 9.5, color: GOLD });
  rightText("PRICE", colPriceRight, y, { font: bold, size: 9.5, color: GOLD });
  rightText("TOTAL", colTotalRight, y, { font: bold, size: 9.5, color: GOLD });

  y -= 5;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: A4.w - MARGIN, y },
    thickness: 0.5,
    color: LINE,
  });
  y -= 14;

  const normText2 = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

  const isRedundant2 = (label: string, candidate: string): boolean => {
    if (!candidate || candidate === label) return true;
    const nl = normText2(label);
    const nc = normText2(candidate);
    return !nc || nl.includes(nc) || nc.includes(nl);
  };

  for (const it of items) {
    const label = it.service || it.description || "Regrouting & waterproof resealing";
    const itemDescLines = wrapLines(label, font, 9, colQtyRight - colDescX - 20).filter(Boolean);
    const extraScope = !isRedundant2(label, it.scope || "")
      ? it.scope!
      : !isRedundant2(label, it.description || "")
      ? it.description!
      : "";
    const scopeLines = extraScope ? wrapLines(extraScope, font, 7.5, colQtyRight - colDescX - 20).filter(Boolean) : [];

    const qty = Number(it.qty || 1);
    const price = Number(it.price || 0);
    const amount = price * qty;

    const rowH = itemDescLines.length * 11 + scopeLines.length * 9.5 + 4;
    ensureRoom(rowH + 10);

    const rowMidY = y;
    for (const ln of itemDescLines) {
      text(ln, colDescX, y, { font, size: 9, color: INK });
      y -= 11;
    }
    for (const ln of scopeLines) {
      text(ln, colDescX, y, { font, size: 7.5, color: INK });
      y -= 9.5;
    }

    rightText(qty > 0 ? String(qty) : "1", colQtyRight, rowMidY, { size: 9 });
    rightText(money(price), colPriceRight, rowMidY, { size: 9 });
    rightText(money(amount), colTotalRight, rowMidY, { size: 9 });

    y -= 3;
  }

  y -= 3;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: A4.w - MARGIN, y },
    thickness: 0.5,
    color: LINE,
  });
  y -= 14;

  // 6. Financial Summary
  const isPaidStatus = Boolean(
    input.statusLabel &&
    /paid/i.test(input.statusLabel) &&
    !/unpaid/i.test(input.statusLabel)
  );
  const amountPaid = input.amountPaid !== undefined
    ? input.amountPaid
    : isPaidStatus
    ? input.total
    : 0;
  const balanceDue = input.balanceDue !== undefined
    ? input.balanceDue
    : Math.max(0, input.total - amountPaid);

  ensureRoom(80);
  const totalsLabelRight = colPriceRight;
  const drawSummary = (label: string, val: string, opts: { strong?: boolean; sz?: number } = {}) => {
    const f = opts.strong ? bold : font;
    const sz = opts.sz ?? (opts.strong ? 10 : 9);
    rightText(label, totalsLabelRight, y, { font: f, size: sz, color: opts.strong ? INK : MUTED });
    rightText(val, colTotalRight, y, { font: f, size: sz, color: INK });
    y -= 13.5;
  };

  drawSummary("SUBTOTAL", money(input.subtotal));
  const taxLabel = input.taxName || "GST (10%)";
  drawSummary(taxLabel, money(input.gst));
  drawSummary("TOTAL", money(input.total), { strong: true });
  drawSummary("AMOUNT PAID", money(amountPaid));
  drawSummary("BALANCE DUE", money(balanceDue), { strong: true, sz: 10.5 });

  y -= 18;

  // 7. HOW TO PAY: & PAYMENT INFORMATION Box
  ensureRoom(130);
  text("HOW TO PAY:", MARGIN, y, { font: bold, size: 13, color: GOLD });
  y -= 13;
  text("We accept payment by: Deposit", MARGIN, y, { size: 9.5, color: INK });
  y -= 10;

  const boxX = MARGIN;
  const boxW = 275;
  const boxH = 76;
  const boxY = y - boxH;

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: CORAL_BORDER,
    borderWidth: 0.8,
  });

  const bulletX = boxX + 14;
  const textX = boxX + 22;
  let iy = y - 16;
  text("PAYMENT INFORMATION", boxX + 12, iy, { font: bold, size: 12, color: INK });

  iy -= 14;
  page.drawCircle({ x: bulletX, y: iy + 2.5, size: 1.5, color: INK });
  text("Bank Name: ", textX, iy, { size: 8.5, color: INK });
  text(input.bankName || (groutCaulk ? "-" : "ANZ"), textX + font.widthOfTextAtSize("Bank Name: ", 8.5), iy, { font: bold, size: 8.5, color: INK });

  iy -= 12;
  page.drawCircle({ x: bulletX, y: iy + 2.5, size: 1.5, color: INK });
  text("Account Name: ", textX, iy, { size: 8.5, color: INK });
  text(input.accountName || (groutCaulk ? brand.name : "Groutix Pty Ltd"), textX + font.widthOfTextAtSize("Account Name: ", 8.5), iy, { font: bold, size: 8.5, color: INK });

  iy -= 12;
  page.drawCircle({ x: bulletX, y: iy + 2.5, size: 1.5, color: INK });
  text("Account Number: ", textX, iy, { size: 8.5, color: INK });
  text(groutCaulk ? input.accountNumber || "-" : invoiceAccountNumber(input.accountNumber), textX + font.widthOfTextAtSize("Account Number: ", 8.5), iy, { font: bold, size: 8.5, color: INK });

  iy -= 12;
  page.drawCircle({ x: bulletX, y: iy + 2.5, size: 1.5, color: INK });
  text("BSB: ", textX, iy, { size: 8.5, color: INK });
  text(input.bsb || (groutCaulk ? "-" : "013442"), textX + font.widthOfTextAtSize("BSB: ", 8.5), iy, { font: bold, size: 8.5, color: INK });

  y = boxY - 26;

  // 8. TERMS & CONDITIONS (Page 1 bottom)
  ensureRoom(80);
  const tcTitle = "TERMS & CONDITIONS";
  const tcW = bold.widthOfTextAtSize(tcTitle, 15);
  text(tcTitle, (A4.w - tcW) / 2, y, { font: bold, size: 15, color: BLUE_TITLE });
  y -= 16;

  const tcStartX = (A4.w - 210) / 2;
  const dueDateStr = input.dueDate || (groutCaulk ? "as agreed with Grout & Caulk" : "within 7 days of invoice date");
  page.drawCircle({ x: tcStartX, y: y + 2.5, size: 1.5, color: INK });
  text(`Payment is due ${dueDateStr}`, tcStartX + 8, y, { size: 9, color: INK });
  y -= 12;

  page.drawCircle({ x: tcStartX, y: y + 2.5, size: 1.5, color: INK });
  text("Access our Terms & Conditions", tcStartX + 8, y, { size: 9, color: INK });
  y -= 11;

  const tcLink = groutCaulk ? brand.termsUrl : "https://groutix.com/terms-and-conditions/.";
  text(tcLink, tcStartX + 8, y, { size: 9, color: LINK_BLUE });
  page.drawLine({
    start: { x: tcStartX + 8, y: y - 1 },
    end: { x: tcStartX + 8 + font.widthOfTextAtSize(tcLink, 9), y: y - 1 },
    thickness: 0.5,
    color: LINK_BLUE,
  });

  const bytes = await doc.save();
  return Buffer.from(bytes).toString("base64");
}
