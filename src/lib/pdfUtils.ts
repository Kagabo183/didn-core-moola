/**
 * Shared PDF template utilities for MoolaCore reports.
 * All PDF exports across every role use these helpers for visual consistency.
 */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { UserOptions } from "jspdf-autotable";

// ─── Brand palette ────────────────────────────────────────────────────────────
export const C_INDIGO:  [number, number, number] = [79,  70,  229];
export const C_INDIGO2: [number, number, number] = [55,  48,  163]; // darker stripe
export const C_WHITE:   [number, number, number] = [255, 255, 255];
export const C_DARK:    [number, number, number] = [15,  23,  42];
export const C_GRAY50:  [number, number, number] = [248, 250, 252];
export const C_GRAY100: [number, number, number] = [241, 243, 245];
export const C_GRAY200: [number, number, number] = [229, 231, 235];
export const C_SLATE:   [number, number, number] = [100, 116, 139];

export const PDF_MARGIN = 14;

// ─── Header band ─────────────────────────────────────────────────────────────
/**
 * Draws the branded header band.
 * @param doc      jsPDF instance
 * @param title    Report title (shown after "MoolaCore —")
 * @param lines    Up to 3 subtitle lines shown below the title
 * @returns        The Y coordinate where body content should start
 */
export function pdfHeader(doc: jsPDF, title: string, lines: string[]): number {
  const pw    = doc.internal.pageSize.getWidth();
  const bandH = Math.max(32, 16 + lines.length * 7 + 6);

  // Main indigo band
  doc.setFillColor(...C_INDIGO);
  doc.rect(0, 0, pw, bandH, "F");

  // Darker left accent stripe
  doc.setFillColor(...C_INDIGO2);
  doc.rect(0, 0, 4, bandH, "F");

  // Title row
  doc.setTextColor(...C_WHITE);
  doc.setFontSize(14); doc.setFont("helvetica", "bold");
  doc.text("MoolaCore", PDF_MARGIN, 12);
  const mw = doc.getTextWidth("MoolaCore");
  doc.setFontSize(11); doc.setFont("helvetica", "normal");
  doc.text(` — ${title}`, PDF_MARGIN + mw, 12);

  // Subtitle lines
  doc.setFontSize(7.5); doc.setFont("helvetica", "normal");
  lines.forEach((line, i) => doc.text(line, PDF_MARGIN, 20 + i * 7));

  doc.setTextColor(...C_DARK);
  return bandH + 7;
}

// ─── Summary metric box ───────────────────────────────────────────────────────
/**
 * Draws a card-style summary block with key/value pairs arranged in a grid.
 * @param items Array of {label, value} pairs — value shown large, label beneath
 * @param cols  Number of columns in the grid (default 3)
 * @returns     Y position after the box
 */
export function pdfSummaryBox(
  doc: jsPDF,
  startY: number,
  items: { label: string; value: string }[],
  cols = 3,
): number {
  const pw   = doc.internal.pageSize.getWidth();
  const boxW = pw - PDF_MARGIN * 2;
  const rows = Math.ceil(items.length / cols);
  const boxH = rows * 14 + 10;

  doc.setFillColor(...C_GRAY50);
  doc.setDrawColor(...C_GRAY200);
  doc.roundedRect(PDF_MARGIN, startY, boxW, boxH, 3, 3, "FD");

  items.forEach((item, i) => {
    const col  = i % cols;
    const row  = Math.floor(i / cols);
    const colW = boxW / cols;
    const x    = PDF_MARGIN + 6 + col * colW;
    const y    = startY + 9 + row * 14;

    doc.setFontSize(9); doc.setFont("helvetica", "bold");
    doc.setTextColor(...C_DARK);
    doc.text(item.value, x, y);

    doc.setFontSize(6.5); doc.setFont("helvetica", "normal");
    doc.setTextColor(...C_SLATE);
    doc.text(item.label, x, y + 5);
  });

  doc.setTextColor(...C_DARK);
  return startY + boxH + 6;
}

// ─── Section heading ──────────────────────────────────────────────────────────
export function pdfSection(doc: jsPDF, y: number, title: string): number {
  doc.setFontSize(9); doc.setFont("helvetica", "bold");
  doc.setTextColor(...C_INDIGO);
  doc.text(title.toUpperCase(), PDF_MARGIN, y);
  doc.setDrawColor(...C_INDIGO);
  doc.setLineWidth(0.5);
  doc.line(PDF_MARGIN, y + 1.5, doc.internal.pageSize.getWidth() - PDF_MARGIN, y + 1.5);
  doc.setDrawColor(...C_GRAY200);
  doc.setTextColor(...C_DARK);
  return y + 8;
}

// ─── autoTable style preset ───────────────────────────────────────────────────
export function pdfTable(doc: jsPDF, options: UserOptions): void {
  autoTable(doc, {
    headStyles: {
      fillColor: C_INDIGO,
      textColor: C_WHITE,
      fontStyle: "bold",
      fontSize: 8,
      cellPadding: { top: 4, bottom: 4, left: 4, right: 4 },
    },
    alternateRowStyles: {
      fillColor: C_GRAY50,
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: C_DARK,
      cellPadding: { top: 3, bottom: 3, left: 4, right: 4 },
    },
    styles: {
      overflow: "ellipsize",
      lineColor: C_GRAY200,
      lineWidth: 0.2,
    },
    margin: { left: PDF_MARGIN, right: PDF_MARGIN },
    ...options,
  });
}

// ─── Page footer ──────────────────────────────────────────────────────────────
/**
 * Call AFTER all content is added. Adds page numbers and date to every page.
 */
export function pdfFooters(doc: jsPDF): void {
  const pages = (doc as any).internal.getNumberOfPages();
  const pw    = doc.internal.pageSize.getWidth();
  const ph    = doc.internal.pageSize.getHeight();

  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...C_GRAY200);
    doc.setLineWidth(0.3);
    doc.line(PDF_MARGIN, ph - 11, pw - PDF_MARGIN, ph - 11);
    doc.setFontSize(7); doc.setFont("helvetica", "normal");
    doc.setTextColor(...C_SLATE);
    doc.text(`Page ${p} of ${pages}`, PDF_MARGIN, ph - 5);
    doc.text(
      `MoolaCore  ·  ${new Date().toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}`,
      pw - PDF_MARGIN, ph - 5, { align: "right" },
    );
  }
}
