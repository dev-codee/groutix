import { strToU8, zipSync } from "fflate";
import { EARNINGS_REPORT_COLUMNS, earningsReportDisplayRows, type TeamEarningsReport } from "./teamEarningsReport";

export const EARNINGS_EXPORT_TYPES = {
  docx: { label: "Word", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  pdf: { label: "PDF", mime: "application/pdf" },
  xlsx: { label: "Excel", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
} as const;
export type EarningsExportFormat = keyof typeof EARNINGS_EXPORT_TYPES;

const wordNamespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const sheetNamespace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const packageNamespace = "http://schemas.openxmlformats.org/package/2006";
const relationshipNamespace = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const columns = ["A", "B", "C", "D", "E", "F", "G", "H"];
const xml = (text: string) => text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/gu, "").replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]!);
const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function officeFile(main: string, contentType: string, parts: Record<string, string>, extras = "") {
  return zipSync(Object.fromEntries(Object.entries({
    "[Content_Types].xml": `<Types xmlns="${packageNamespace}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/${main}" ContentType="${contentType}"/>${extras}</Types>`,
    "_rels/.rels": `<Relationships xmlns="${packageNamespace}/relationships"><Relationship Id="rId1" Type="${relationshipNamespace}/officeDocument" Target="${main}"/></Relationships>`,
    ...parts,
  }).map(([path, content]) => [path, strToU8(declaration + content)])));
}

function wordReport(report: TeamEarningsReport) {
  const widths = [780, 2200, 1900, 1680, 1690, 3300, 1800, 1900];
  const tableRows = [[...EARNINGS_REPORT_COLUMNS], ...earningsReportDisplayRows(report)];
  function paragraph(value: string, { bold = false, white = false, align = "left", size = 20 } = {}) {
    const content = value.split("\n").map(line => `<w:t xml:space="preserve">${xml(line)}</w:t>`).join("<w:br/>");
    return `<w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="${align}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="${size}"/>${bold ? "<w:b/>" : ""}<w:color w:val="${white ? "FFFFFF" : "172B4D"}"/></w:rPr>${content}</w:r></w:p>`;
  }
  const body = tableRows.map((row, index) => {
    const isTotal = index >= tableRows.length - 2;
    const fill = index === 0 ? "16366A" : isTotal ? "E8EEF8" : index % 2 === 0 ? "F3F6FB" : "FFFFFF";
    return `<w:tr><w:trPr><w:cantSplit/>${index === 0 ? "<w:tblHeader/>" : ""}</w:trPr>${row.map((value, column) => `<w:tc><w:tcPr><w:tcW w:w="${widths[column]}" w:type="dxa"/><w:shd w:fill="${fill}"/><w:vAlign w:val="top"/></w:tcPr>${paragraph(value, { bold: !index || isTotal, white: !index, align: column >= 6 ? "right" : "left" })}</w:tc>`).join("")}</w:tr>`;
  }).join("");
  const document = `<w:document xmlns:w="${wordNamespace}"><w:body>${paragraph("Team Earnings", { bold: true, size: 32 })}<w:p/><w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((sum, width) => sum + width, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="86" w:type="dxa"/><w:bottom w:w="86" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(width => `<w:gridCol w:w="${width}"/>`).join("")}</w:tblGrid>${body}</w:tbl><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="540" w:right="650" w:bottom="540" w:left="650" w:header="200" w:footer="200" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  return officeFile("word/document.xml", "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml", { "word/document.xml": document });
}

function excelReport(report: TeamEarningsReport) {
  type Cell = string | number | { value: number; formula: string };
  const widths = [10, 28, 22, 22, 20, 38, 19, 19];
  const count = report.rows.length + 2;
  const dollars = (cents: number) => cents / 100;
  const { technicianCents, expenseCents, groutixCents } = report.totals;
  const dateSerial = (value: string) => {
    const raw = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(raw) ? raw / 86400000 + 25569 : "";
  };
  const allRows: Cell[][] = [
    [...EARNINGS_REPORT_COLUMNS],
    ...report.rows.map(row => [row.number, row.name, row.status, dateSerial(row.completedDate), row.invoiceStatus, row.shares, dollars(row.expenseCents), dollars(row.groutixCents)]),
    ["", "Totals", "", "", "", dollars(technicianCents),
      { value: dollars(expenseCents), formula: report.rows.length ? `SUM(G2:G${count - 1})` : "0" },
      { value: dollars(groutixCents), formula: report.rows.length ? `SUM(H2:H${count - 1})` : "0" }],
    ["", "Grand Total", "", "", "", "", "", { value: dollars(report.grandTotalCents), formula: `SUM(F${count}:H${count})` }],
  ];
  const sheetRows = allRows.map((row, index) => {
    const lines = Math.max(...row.map((value, column) => typeof value !== "string" ? 1
      : value.split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / (widths[column] - 3))), 0)));
    const height = index === 0 ? 32 : Math.min(409, Math.max(24, lines * 15 + 8));
    return `<row r="${index + 1}" ht="${height}" customHeight="1">${row.map((value, column) => {
      const coordinate = `${columns[column]}${index + 1}`;
      const style = index === 0 ? 1 : index >= count - 1 ? column >= 5 ? 5 : 4 : column >= 6 ? 3 : column === 3 ? 6 : 2;
      const start = `<c r="${coordinate}" s="${style}"`;
      if (typeof value === "number") return `${start}><v>${value}</v></c>`;
      if (typeof value === "object") return `${start}><f>${xml(value.formula)}</f><v>${value.value}</v></c>`;
      return `${start} t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
    }).join("")}</row>`;
  }).join("");
  const style = (fontId: number, fillId: number, numFmtId = 0) => `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="0" xfId="0" applyAlignment="1"${numFmtId ? ' applyNumberFormat="1"' : ""}><alignment wrapText="1" vertical="top"/></xf>`;
  const styles = `<styleSheet xmlns="${sheetNamespace}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;AUD &quot;#,##0.00"/><numFmt numFmtId="165" formatCode="dd mmm yyyy"/></numFmts><fonts count="3"><font><name val="Calibri"/><sz val="11"/><color rgb="FF172B4D"/></font><font><name val="Calibri"/><sz val="11"/><b/><color rgb="FFFFFFFF"/></font><font><name val="Calibri"/><sz val="11"/><b/><color rgb="FF172B4D"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF16366A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${style(0, 0)}${style(1, 2)}${style(0, 0)}${style(0, 0, 164)}${style(2, 3)}${style(2, 3, 164)}${style(0, 0, 165)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const sheet = `<worksheet xmlns="${sheetNamespace}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:H${count + 1}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A1:H${count - 1}"/><pageMargins left="0.25" right="0.25" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  return officeFile("xl/workbook.xml", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml", {
    "xl/workbook.xml": `<workbook xmlns="${sheetNamespace}" xmlns:r="${relationshipNamespace}"><sheets><sheet name="Team Earnings" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'Team Earnings'!$1:$1</definedName></definedNames><calcPr fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${packageNamespace}/relationships"><Relationship Id="rId1" Type="${relationshipNamespace}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${relationshipNamespace}/styles" Target="styles.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": sheet,
    "xl/styles.xml": styles,
  }, '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>');
}

async function pdfReport(report: TeamEarningsReport) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle("Team Earnings");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const supported = new Set(regular.getCharacterSet());
  const widths = [41, 130, 83, 100, 92, 151, 81, 112];
  const pageWidth = 842;
  const pageHeight = 595;
  const margin = 26;
  const fontSize = 9;
  const lineHeight = 12;
  const pad = 6;
  const navy = rgb(0.086, 0.21, 0.42);
  const ink = rgb(0.09, 0.17, 0.3);
  const white = rgb(1, 1, 1);
  const alternate = rgb(0.952, 0.965, 0.985);
  const footer = rgb(0.91, 0.936, 0.973);

  const printable = (text: string) => [...text].map(character => supported.has(character.codePointAt(0)!) ? character
    : character.normalize("NFKD").replace(/\p{Mark}/gu, "").replace(/[^\x20-\x7e]/g, "") || "?").join("");
  function wrap(text: string, width: number, font: typeof regular): string[] {
    const fits = (line: string) => font.widthOfTextAtSize(line, fontSize) <= width - pad * 2;
    return text.split("\n").flatMap(paragraph => {
      const lines: string[] = [];
      let line = "";
      for (const word of printable(paragraph).split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (fits(next)) { line = next; continue; }
        if (line) { lines.push(line); line = ""; }
        for (const character of word) {
          if (!fits(line + character)) { lines.push(line); line = ""; }
          line += character;
        }
      }
      return [...lines, line];
    });
  }

  function addPage() {
    const page = doc.addPage();
    page.setSize(pageWidth, pageHeight);
    return page;
  }
  let page = addPage();
  let y = pageHeight - 58;
  function draw(lines: string[][], font: typeof regular, fill: ReturnType<typeof rgb>, color: ReturnType<typeof rgb>) {
    const height = Math.max(1, ...lines.map(column => column.length)) * lineHeight + pad * 2;
    page.drawRectangle({ x: margin, y: y - height, width: pageWidth - margin * 2, height, color: fill });
    let x = margin;
    for (const [column, width] of widths.entries()) {
      lines[column].forEach((line, index) => {
        const text = column >= 6 ? x + width - pad - font.widthOfTextAtSize(line, fontSize) : x + pad;
        page.drawText(line, { x: text, y: y - pad - fontSize - index * lineHeight, size: fontSize, font, color });
      });
      x += width;
    }
    y -= height;
  }
  function header() {
    page.drawText("Team Earnings", { x: margin, y: pageHeight - 37, font: bold, size: 21, color: ink });
    draw(EARNINGS_REPORT_COLUMNS.map((column, index) => wrap(column, widths[index], bold)), bold, navy, white);
  }
  function nextPage() {
    page = addPage();
    y = pageHeight - 58;
    header();
  }
  header();
  const rows = earningsReportDisplayRows(report);
  for (const [index, row] of rows.entries()) {
    const total = index >= report.rows.length;
    const font = total ? bold : regular;
    const lines = row.map((value, column) => wrap(value, widths[column], font));
    const length = Math.max(...lines.map(column => column.length));
    const fullHeight = length * lineHeight + pad * 2;
    if (y - fullHeight < margin) nextPage();
    for (let offset = 0; offset < length;) {
      const lineLimit = Math.max(1, Math.floor((y - margin - pad * 2) / lineHeight));
      draw(lines.map(column => column.slice(offset, offset + lineLimit)), font, total ? footer : index % 2 ? alternate : white, ink);
      offset += lineLimit;
      if (offset < length) nextPage();
    }
  }
  for (const [index, page] of doc.getPages().entries()) {
    page.drawText(`${index + 1} / ${doc.getPageCount()}`, { x: pageWidth - 62, y: 14, size: 8, font: regular, color: ink });
  }
  return doc.save();
}

export async function exportTeamEarningsReport(report: TeamEarningsReport, format: EarningsExportFormat) {
  if (format === "docx") return wordReport(report);
  if (format === "xlsx") return excelReport(report);
  return pdfReport(report);
}
