import { formatCurrency } from '../../cost-calculator/currencies';
import type { TripBooking } from './bookings';
import {
  formatTimeShort,
  sortItineraryItems,
  type ItineraryDay,
  type ItineraryItem,
  type PlannerBudgetSummary,
  type TripRecord,
  type TripTravellerRecord,
} from './planner';

function escapeIcsText(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function foldIcsLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let remaining = line;
  parts.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length > 0) {
    parts.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return parts.join('\r\n');
}

function compactDate(dateIso: string): string | null {
  const m = String(dateIso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3]}`;
}

function nextDayCompact(dateIso: string): string | null {
  const m = String(dateIso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1));
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

function compactTime(timeStr: string | null | undefined): string | null {
  const m = String(timeStr || '').trim().match(/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!m) return null;
  return `${m[1]}${m[2]}${m[3] || '00'}`;
}

export interface IcsExportOptions {
  trip: TripRecord;
  days: ItineraryDay[];
  items: ItineraryItem[];
  timezone?: string;
  reminderMinutesBefore?: number | null;
  generatedAt?: Date;
}

export interface IcsExportResult {
  icsContent: string;
  exportedEvents: number;
  skippedEvents: number;
}

/**
 * Generates an RFC 5545 compliant `.ics` calendar file for a trip itinerary.
 * - Uses stable UIDs (`thp-${trip.id}-${item.id}@safargo.local`).
 * - Uses `VALUE=DATE` all-day events when an activity has no start time (never invents times).
 * - Applies `TZID` when a valid IANA timezone is supplied.
 */
export function buildItineraryIcs({
  trip,
  days,
  items,
  timezone = '',
  reminderMinutesBefore = null,
  generatedAt = new Date(),
}: IcsExportOptions): IcsExportResult {
  const dtStamp = generatedAt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const safeTz = String(timezone || '').trim();
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Safar Go Traveler Helper Platform//Unified Trip Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldIcsLine(`X-WR-CALNAME:${escapeIcsText(trip.trip_name || 'Trip Itinerary')}`),
  ];

  if (safeTz) {
    lines.push(foldIcsLine(`X-WR-TIMEZONE:${escapeIcsText(safeTz)}`));
  }

  let exportedEvents = 0;
  let skippedEvents = 0;

  for (const day of days) {
    const baseDate = compactDate(day.date || '');
    if (!baseDate) {
      const count = items.filter((i) => i.itinerary_day_id === day.id).length;
      skippedEvents += count;
      continue;
    }

    const dayItems = sortItineraryItems(items.filter((i) => i.itinerary_day_id === day.id));
    for (const item of dayItems) {
      if (!String(item.title || '').trim()) {
        skippedEvents += 1;
        continue;
      }

      const startT = compactTime(item.start_time);
      const endT = compactTime(item.end_time);
      const uid = `thp-${trip.id}-${item.id}@safargo.local`;

      lines.push('BEGIN:VEVENT');
      lines.push(foldIcsLine(`UID:${uid}`));
      lines.push(`DTSTAMP:${dtStamp}`);

      if (startT) {
        if (safeTz) {
          lines.push(`DTSTART;TZID=${safeTz}:${baseDate}T${startT}`);
          lines.push(`DTEND;TZID=${safeTz}:${baseDate}T${endT && endT >= startT ? endT : startT}`);
        } else {
          lines.push(`DTSTART:${baseDate}T${startT}`);
          lines.push(`DTEND:${baseDate}T${endT && endT >= startT ? endT : startT}`);
        }
      } else {
        const endDate = nextDayCompact(day.date || '') || baseDate;
        lines.push(`DTSTART;VALUE=DATE:${baseDate}`);
        lines.push(`DTEND;VALUE=DATE:${endDate}`);
      }

      lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(item.title)}`));

      const descParts: string[] = [];
      if (item.description) descParts.push(item.description);
      if (item.estimated_cost && Number(item.estimated_cost) > 0) {
        descParts.push(`Estimated cost: ${item.estimated_cost} ${trip.primary_currency}`);
      }
      if (item.notes) descParts.push(`Notes: ${item.notes}`);
      if (descParts.length > 0) {
        lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`));
      }

      if (item.location) {
        lines.push(foldIcsLine(`LOCATION:${escapeIcsText(item.location)}`));
      }

      if (
        startT &&
        typeof reminderMinutesBefore === 'number' &&
        Number.isFinite(reminderMinutesBefore) &&
        reminderMinutesBefore > 0
      ) {
        lines.push('BEGIN:VALARM');
        lines.push(`TRIGGER:-PT${Math.round(reminderMinutesBefore)}M`);
        lines.push('ACTION:DISPLAY');
        lines.push(foldIcsLine(`DESCRIPTION:Reminder: ${escapeIcsText(item.title)}`));
        lines.push('END:VALARM');
      }

      lines.push('END:VEVENT');
      exportedEvents += 1;
    }
  }

  lines.push('END:VCALENDAR');
  return {
    icsContent: `${lines.join('\r\n')}\r\n`,
    exportedEvents,
    skippedEvents,
  };
}

export function downloadIcsFile(filename: string, icsContent: string): void {
  const safeName =
    String(filename || 'itinerary')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'itinerary';
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

export interface PdfExportOptions {
  trip: TripRecord;
  days: ItineraryDay[];
  items: ItineraryItem[];
  budgetSummary?: PlannerBudgetSummary | null;
  travellers?: TripTravellerRecord[];
}

/**
 * Generates clean, printable HTML suitable for saving as PDF via the browser print dialog.
 */
export function buildItineraryPrintHtml({
  trip,
  days,
  items,
  budgetSummary = null,
  travellers = [],
}: PdfExportOptions): string {
  const dest = [trip.destination_city, trip.destination_country].filter(Boolean).join(', ');
  const travellerSummary =
    travellers.length > 0
      ? travellers.map((t) => `${escapeHtml(t.label)} (${escapeHtml(t.traveller_type)})`).join(', ')
      : `${trip.travellers_total} total (${trip.adults_count} adults, ${trip.children_count} children)`;

  const budgetHtml = budgetSummary
    ? `<section class="card">
        <h2>Budget Summary (${escapeHtml(budgetSummary.currency)})</h2>
        <div class="grid">
          <div><span class="label">Target Budget</span><strong>${escapeHtml(formatCurrency(budgetSummary.targetBudget, budgetSummary.currency))}</strong></div>
          <div><span class="label">Estimated Total</span><strong>${escapeHtml(formatCurrency(budgetSummary.estimatedTotal, budgetSummary.currency))}</strong></div>
          <div><span class="label">Remaining</span><strong>${escapeHtml(formatCurrency(budgetSummary.remainingBudget, budgetSummary.currency))}</strong></div>
          <div><span class="label">Utilization</span><strong>${budgetSummary.utilizationPct.toFixed(1)}%</strong></div>
        </div>
      </section>`
    : '';

  const daysHtml = days
    .map((day) => {
      const dayItems = sortItineraryItems(items.filter((i) => i.itinerary_day_id === day.id));
      const rows = dayItems.length
        ? dayItems
            .map((item) => {
              const timing =
                item.start_time || item.end_time
                  ? `${formatTimeShort(item.start_time) || '—'} – ${formatTimeShort(item.end_time) || '—'}`
                  : 'Flexible time';
              return `<li>
                <div class="item-head">
                  <strong>${escapeHtml(item.title)}</strong>
                  <span>${escapeHtml(formatCurrency(Number(item.estimated_cost || 0), trip.primary_currency))}</span>
                </div>
                <div class="meta">${escapeHtml(timing)} · ${escapeHtml(item.category)}${item.location ? ` · ${escapeHtml(item.location)}` : ''}</div>
                ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ''}
                ${item.notes ? `<p class="note">Note: ${escapeHtml(item.notes)}</p>` : ''}
              </li>`;
            })
            .join('')
        : '<li class="empty">No activities planned for this day.</li>';

      return `<section class="day">
        <h3>Day ${day.day_number}${day.title ? ` — ${escapeHtml(day.title)}` : ''}${day.date ? ` <span class="date">(${escapeHtml(day.date)})</span>` : ''}</h3>
        <ul>${rows}</ul>
      </section>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(trip.trip_name)} — Itinerary</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  h1 { margin: 0 0 4px; color: #0f766e; font-size: 24px; }
  h2 { margin: 0 0 10px; font-size: 16px; color: #0f766e; }
  h3 { margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #cbd5e1; font-size: 15px; }
  .subtitle { color: #475569; font-size: 13px; margin-bottom: 16px; }
  .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; margin-bottom: 18px; background: #f8fafc; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
  .label { display: block; font-size: 11px; color: #64748b; text-transform: uppercase; }
  ul { list-style: none; padding: 0; margin: 0; }
  li { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; }
  .item-head { display: flex; justify-content: space-between; gap: 12px; }
  .meta { font-size: 12px; color: #64748b; margin-top: 2px; }
  p { margin: 4px 0 0; font-size: 13px; }
  .note { font-style: italic; color: #475569; }
  .date { font-weight: 400; color: #64748b; }
  .empty { color: #64748b; font-style: italic; }
  @media print { body { margin: 10mm; } .card, li { break-inside: avoid; } }
</style>
</head>
<body>
  <h1>${escapeHtml(trip.trip_name)}</h1>
  <div class="subtitle">${escapeHtml(dest)} · ${escapeHtml(trip.departure_date)} to ${escapeHtml(trip.return_date)} · Travellers: ${travellerSummary}</div>
  ${budgetHtml}
  ${daysHtml || '<p class="empty">No itinerary days added yet.</p>'}
  <div class="subtitle" style="margin-top:20px;">Exported from Safar Go / Traveler Helper Platform</div>
</body>
</html>`;
}

export function exportItineraryToPdf(options: PdfExportOptions): boolean {
  if (typeof window === 'undefined') return false;
  const popup = window.open('', '_blank', 'width=900,height=700');
  if (!popup) return false;
  const html = buildItineraryPrintHtml(options);
  popup.document.open();
  popup.document.write(html);
  popup.document.close();
  popup.focus();
  popup.print();
  return true;
}

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildItineraryCsv(
  trip: TripRecord,
  days: ItineraryDay[],
  items: ItineraryItem[]
): string {
  const dayMap = new Map(days.map((d) => [d.id, d]));
  const header = ['Day', 'Date', 'Title', 'Start Time', 'End Time', 'Category', 'Status', 'Location', 'Estimated Cost', 'Currency', 'Notes'];
  const rows = [header.join(',')];
  for (const item of sortItineraryItems(items)) {
    const day = dayMap.get(item.itinerary_day_id);
    rows.push(
      [
        day ? day.day_number : '',
        day?.date || '',
        item.title,
        formatTimeShort(item.start_time),
        formatTimeShort(item.end_time),
        item.category,
        item.status,
        item.location || '',
        item.estimated_cost ?? 0,
        trip.primary_currency,
        item.notes || '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return `\uFEFF${rows.join('\r\n')}`;
}

export function buildBookingsCsv(bookings: TripBooking[]): string {
  const header = ['Category', 'Provider', 'Confirmation #', 'Travel Date', 'Amount', 'Currency', 'Booking Status', 'Payment Status', 'Cancellation Deadline', 'Notes'];
  const rows = [header.join(',')];
  for (const b of bookings) {
    rows.push(
      [
        b.category,
        b.provider,
        b.confirmation_number || '',
        b.travel_date || '',
        b.amount,
        b.currency,
        b.booking_status,
        b.payment_status,
        b.cancellation_deadline || '',
        b.notes || '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return `\uFEFF${rows.join('\r\n')}`;
}

export function buildExpensesCsv(
  trip: TripRecord,
  expenses: ReadonlyArray<{
    title: string;
    category: string;
    expense_date?: string | null;
    unit_amount: number;
    quantity?: number;
    currency?: string;
    actual_amount?: number | null;
    is_estimate?: boolean;
    notes?: string;
  }> = [],
  itineraryItems: ItineraryItem[] = []
): string {
  const header = ['Source', 'Title', 'Category', 'Date', 'Estimated Amount', 'Confirmed Actual', 'Currency', 'Status', 'Notes'];
  const rows = [header.join(',')];
  for (const e of expenses) {
    const qty = Number(e.quantity ?? 1);
    const est = Math.round(Number(e.unit_amount || 0) * qty * 100) / 100;
    rows.push(
      [
        'Feature 7 Expense',
        e.title,
        e.category,
        e.expense_date || '',
        est,
        e.actual_amount ?? '',
        e.currency || trip.primary_currency,
        e.is_estimate === false ? 'Confirmed' : 'Estimate',
        e.notes || '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  for (const item of itineraryItems) {
    if (!item.estimated_cost || Number(item.estimated_cost) <= 0) continue;
    rows.push(
      [
        'Itinerary Activity',
        item.title,
        item.category,
        '',
        Number(item.estimated_cost),
        '',
        trip.primary_currency,
        item.status,
        item.notes || '',
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return `\uFEFF${rows.join('\r\n')}`;
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const safeName =
    String(filename || 'export')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'export';
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ---------------------------------------------------------------------------
// Real Binary PDF 1.4 Generator (Zero External Dependencies)
// Generates a genuine downloadable `.pdf` with proper pagination, xref table,
// header/footer, page numbers ("Page X of Y"), and wrapped text lines.
// ---------------------------------------------------------------------------

function escapePdfText(raw: string): string {
  // Convert to printable ASCII range cleanly for standard Helvetica Type1 font.
  return String(raw || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapPdfText(text: string, maxChars = 84): string[] {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = w;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface PdfLineEntry {
  text: string;
  size: number;
  bold?: boolean;
  gapAfter?: number;
}

export function buildItineraryPdfBytes({
  trip,
  days,
  items,
  budgetSummary = null,
  travellers = [],
  bookings = [],
}: PdfExportOptions & { bookings?: TripBooking[] }): Uint8Array<ArrayBuffer> {
  const entries: PdfLineEntry[] = [];
  const addLine = (text: string, size = 10, bold = false, gapAfter = 4) => {
    const maxChars = size >= 16 ? 52 : size >= 12 ? 68 : 88;
    const wrapped = wrapPdfText(text, maxChars);
    if (wrapped.length === 0) return;
    wrapped.forEach((line, idx) => {
      entries.push({ text: line, size, bold, gapAfter: idx === wrapped.length - 1 ? gapAfter : 2 });
    });
  };

  const dest = [trip.destination_city, trip.destination_country].filter(Boolean).join(', ') || 'Destination TBD';
  addLine(trip.trip_name || 'Trip Itinerary', 18, true, 6);
  addLine(`${dest} | ${trip.departure_date} to ${trip.return_date}`, 11, false, 4);
  addLine(
    `Travellers: ${
      travellers.length > 0
        ? travellers.map((t) => `${t.label} (${t.traveller_type})`).join(', ')
        : `${trip.travellers_total} (${trip.adults_count} adults, ${trip.children_count} children)`
    }`,
    10,
    false,
    10
  );

  if (budgetSummary) {
    addLine('Financial Summary', 13, true, 4);
    addLine(
      `Target Budget: ${budgetSummary.targetBudget.toFixed(2)} ${budgetSummary.currency} | Estimated: ${budgetSummary.estimatedTotal.toFixed(2)} ${budgetSummary.currency} | Remaining: ${budgetSummary.remainingBudget.toFixed(2)} ${budgetSummary.currency} (${budgetSummary.utilizationPct.toFixed(1)}%)`,
      10,
      false,
      10
    );
  }

  addLine('Daily Itinerary', 13, true, 4);
  if (days.length === 0) {
    addLine('No itinerary days added yet.', 10, false, 8);
  } else {
    for (const day of days) {
      addLine(
        `Day ${day.day_number}${day.title ? ` - ${day.title}` : ''}${day.date ? ` (${day.date})` : ''}`,
        11,
        true,
        3
      );
      const dayItems = sortItineraryItems(items.filter((i) => i.itinerary_day_id === day.id));
      if (dayItems.length === 0) {
        addLine('  No activities planned.', 10, false, 5);
      } else {
        for (const item of dayItems) {
          const timing =
            item.start_time || item.end_time
              ? `${formatTimeShort(item.start_time) || '--'} - ${formatTimeShort(item.end_time) || '--'}`
              : 'Flexible time';
          const cost = `${Number(item.estimated_cost || 0).toFixed(2)} ${trip.primary_currency}`;
          addLine(
            `  - ${item.title} [${timing}] (${item.category}) - ${cost}`,
            10,
            false,
            item.description || item.location ? 1 : 3
          );
          if (item.location) addLine(`    Location: ${item.location}`, 9, false, item.description ? 1 : 3);
          if (item.description) addLine(`    ${item.description}`, 9, false, 3);
        }
      }
      entries.push({ text: '', size: 6, gapAfter: 6 });
    }
  }

  if (bookings.length > 0) {
    addLine('Bookings & Reservations', 13, true, 4);
    for (const b of bookings) {
      addLine(
        `  - ${b.provider} (${b.category}, ${b.booking_status}) - ${Number(b.amount || 0).toFixed(2)} ${b.currency}${b.confirmation_number ? ` [Ref: ${b.confirmation_number}]` : ''}`,
        10,
        false,
        3
      );
    }
    entries.push({ text: '', size: 6, gapAfter: 6 });
  }

  addLine('Safety Notice', 11, true, 3);
  addLine(
    'Safar Go does not dispatch emergency services. Verify local official numbers directly.',
    9,
    false,
    4
  );

  // Paginate onto A4 (595 x 842 pt)
  const pageHeight = 842;
  const topY = 790;
  const bottomY = 58;
  const pages: Array<Array<PdfLineEntry & { y: number }>> = [[]];
  let y = topY;

  for (const entry of entries) {
    const step = entry.size + (entry.gapAfter ?? 3);
    if (y - step < bottomY) {
      pages.push([]);
      y = topY;
    }
    if (entry.text) {
      pages[pages.length - 1].push({ ...entry, y });
    }
    y -= step;
  }

  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj(''); // placeholder 1
  const pagesId = addObj(''); // placeholder 2
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds: number[] = [];
  const totalPages = pages.length;

  pages.forEach((pageEntries, pageIdx) => {
    const streamCmds: string[] = [
      'BT',
      `/F2 8 Tf`,
      '42 815 Td',
      `(Safar Go / Traveler Helper Platform) Tj`,
      'ET',
    ];

    for (const line of pageEntries) {
      const fontKey = line.bold ? '/F2' : '/F1';
      streamCmds.push('BT', `${fontKey} ${line.size} Tf`, `42 ${line.y} Td`, `(${escapePdfText(line.text)}) Tj`, 'ET');
    }

    // Footer with page numbering
    streamCmds.push(
      'BT',
      '/F1 8 Tf',
      '42 32 Td',
      `(Page ${pageIdx + 1} of ${totalPages}) Tj`,
      'ET'
    );

    const streamStr = streamCmds.join('\n');
    const contentId = addObj(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 ${pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(new ArrayBuffer(pdf.length));
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function downloadItineraryPdf(options: PdfExportOptions & { bookings?: TripBooking[] }): void {
  const bytes = buildItineraryPdfBytes(options);
  const safeName =
    String(options.trip.trip_name || 'itinerary')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'itinerary';
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}
