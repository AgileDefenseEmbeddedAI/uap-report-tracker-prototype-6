import PDFDocument from 'pdfkit';
import { Response } from 'express';

interface ReportRow {
  id: number;
  report_number: string;
  title: string;
  description: string;
  incident_date: string | null;
  location: string | null;
  observed_shape: string | null;
  observed_color: string | null;
  observed_behavior: string | null;
  altitude_ft: number | null;
  speed_kts: number | null;
  duration_seconds: number | null;
  status: string;
  classification: string;
  submitter_username: string | null;
  assignee_username: string | null;
  created_at: string;
  updated_at: string;
}

interface AnnotationRow {
  id: number;
  report_id: number;
  username: string;
  content: string;
  status_change_from: string | null;
  status_change_to: string | null;
  created_at: string;
}

interface LinkRow {
  report_number: string;
  title: string;
  status: string;
}

export interface ReportExportData {
  report: ReportRow;
  annotations: AnnotationRow[];
  links: LinkRow[];
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short',
  });
}

function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const CSV_HEADERS = [
  'report_number', 'title', 'status', 'classification', 'incident_date',
  'location', 'observed_shape', 'observed_color', 'altitude_ft', 'speed_kts',
  'duration_seconds', 'submitted_by', 'assigned_to', 'created_at', 'updated_at',
  'annotations',
];

function buildCsvRow(d: ReportExportData): string {
  const { report, annotations } = d;
  const annotationText = annotations
    .map(a => `${a.username} [${fmtDate(a.created_at)}]: ${a.content}`)
    .join('; ');
  const values = [
    report.report_number,
    report.title,
    report.status,
    report.classification,
    report.incident_date,
    report.location,
    report.observed_shape,
    report.observed_color,
    report.altitude_ft,
    report.speed_kts,
    report.duration_seconds,
    report.submitter_username,
    report.assignee_username,
    report.created_at,
    report.updated_at,
    annotationText,
  ];
  return values.map(csvEscape).join(',');
}

export function buildCsv(records: ReportExportData[]): string {
  const BOM = '﻿';
  const header = CSV_HEADERS.join(',');
  const rows = records.map(buildCsvRow);
  return BOM + [header, ...rows].join('\r\n');
}

export function streamPdf(
  records: ReportExportData[],
  exportedById: number,
  res: Response,
): void {
  const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
  res.setHeader('Content-Type', 'application/pdf');
  doc.pipe(res);

  const exportTimestamp = new Date().toUTCString();
  const isBulk = records.length > 1;

  // --- Cover / Agency Header ---
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#666666')
    .text('AGILE DEFENSE — UAP REPORT TRACKING SYSTEM', { align: 'center' });
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(9).fillColor('#999999')
    .text('OFFICIAL USE ONLY — HANDLE PER CLASSIFICATION MARKINGS', { align: 'center' });
  doc.moveDown(0.5);

  if (isBulk) {
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#061033')
      .text(`BULK EXPORT — ${records.length} REPORT${records.length !== 1 ? 'S' : ''}`, { align: 'center' });
  } else {
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#061033')
      .text(`REPORT EXPORT — ${records[0].report.report_number}`, { align: 'center' });
  }

  doc.moveDown(0.4);
  doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor('#cccccc').stroke();
  doc.moveDown(0.8);

  for (let ri = 0; ri < records.length; ri++) {
    const { report, annotations, links } = records[ri];

    if (ri > 0) {
      doc.addPage();
    }

    // Report header
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#888888')
      .text(`[${report.classification.toUpperCase()}]  ${report.report_number}`);
    doc.moveDown(0.2);
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#000000')
      .text(report.title);
    doc.moveDown(0.4);

    // Status row
    doc.font('Helvetica').fontSize(9).fillColor('#555555')
      .text(`Status: ${report.status}   |   Submitted By: ${report.submitter_username ?? '—'}   |   Assigned To: ${report.assignee_username ?? '—'}`);
    doc.moveDown(0.2);
    doc.font('Helvetica').fontSize(9).fillColor('#555555')
      .text(`Created: ${fmtDate(report.created_at)}   |   Last Updated: ${fmtDate(report.updated_at)}`);
    doc.moveDown(0.6);

    // Metadata grid
    sectionHeader(doc, 'REPORT DETAILS');
    const metaFields: [string, string][] = [
      ['Incident Date', report.incident_date ? fmtDate(report.incident_date) : '—'],
      ['Location', report.location ?? '—'],
      ['Shape', report.observed_shape ?? '—'],
      ['Color', report.observed_color ?? '—'],
      ['Altitude (ft)', report.altitude_ft !== null ? String(report.altitude_ft) : '—'],
      ['Speed (kts)', report.speed_kts !== null ? String(report.speed_kts) : '—'],
      ['Duration', report.duration_seconds !== null ? `${report.duration_seconds}s` : '—'],
    ];
    for (const [k, v] of metaFields) {
      keyValue(doc, k, v);
    }
    doc.moveDown(0.6);

    // Description
    sectionHeader(doc, 'INCIDENT DESCRIPTION');
    doc.font('Helvetica').fontSize(10).fillColor('#222222')
      .text(report.description, { align: 'justify' });
    doc.moveDown(0.6);

    // Observed behavior
    if (report.observed_behavior) {
      sectionHeader(doc, 'OBSERVED BEHAVIOR');
      doc.font('Helvetica').fontSize(10).fillColor('#222222')
        .text(report.observed_behavior, { align: 'justify' });
      doc.moveDown(0.6);
    }

    // Linked reports
    if (links.length > 0) {
      sectionHeader(doc, 'LINKED REPORTS');
      links.forEach((l, i) => {
        doc.font('Helvetica').fontSize(10).fillColor('#222222')
          .text(`${i + 1}. ${l.report_number} (${l.status}) — ${l.title}`);
      });
      doc.moveDown(0.6);
    }

    // Annotations
    if (annotations.length > 0) {
      sectionHeader(doc, `REVIEW HISTORY (${annotations.length})`);
      annotations.forEach((a, i) => {
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#333333')
          .text(`${i + 1}. ${a.username}  —  ${fmtDate(a.created_at)}`);
        if (a.status_change_from && a.status_change_to) {
          doc.font('Helvetica-Oblique').fontSize(9).fillColor('#888888')
            .text(`   Status change: ${a.status_change_from} → ${a.status_change_to}`);
        }
        doc.font('Helvetica').fontSize(10).fillColor('#222222')
          .text(`   ${a.content}`, { lineGap: 2 });
        doc.moveDown(0.4);
      });
    }

    // Footer
    addFooter(doc, exportedById, exportTimestamp);
  }

  doc.end();
}

function sectionHeader(doc: PDFKit.PDFDocument, label: string): void {
  doc.moveDown(0.2);
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#666666')
    .text(label, { characterSpacing: 0.8 });
  doc.moveTo(50, doc.y + 2).lineTo(doc.page.width - 50, doc.y + 2)
    .strokeColor('#dddddd').lineWidth(0.5).stroke();
  doc.moveDown(0.5);
}

function keyValue(doc: PDFKit.PDFDocument, key: string, value: string): void {
  const x = doc.x;
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#555555').text(`${key}: `, { continued: true });
  doc.font('Helvetica').fontSize(9).fillColor('#222222').text(value);
  doc.x = x;
}

function addFooter(doc: PDFKit.PDFDocument, userId: number, timestamp: string): void {
  const bottom = doc.page.height - 40;
  doc.moveTo(50, bottom - 8).lineTo(doc.page.width - 50, bottom - 8)
    .strokeColor('#cccccc').lineWidth(0.5).stroke();
  doc.font('Helvetica').fontSize(8).fillColor('#999999')
    .text(
      `Exported by User ID: ${userId}  |  ${timestamp}  |  UAP Report Tracking System`,
      50, bottom - 4,
      { width: doc.page.width - 100, align: 'center' },
    );
}
