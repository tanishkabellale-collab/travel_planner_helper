import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  DOCUMENT_CATEGORIES,
  INCIDENT_CATEGORIES,
  MAX_DOCUMENT_SIZE_BYTES,
} from '../constants';

const VALID_INCIDENT_CATS = new Set(INCIDENT_CATEGORIES.map((c) => c.value));
const VALID_DOC_CATS = new Set(DOCUMENT_CATEGORIES.map((c) => c.value));
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateIncidentForm(input = {}) {
  const errors = {};
  const title = String(input.title || '').trim();
  const description = String(input.description || '').trim();
  const country = String(input.country || '').trim();
  const incidentDate = String(input.incident_date ?? input.incidentDate ?? '').trim();
  const category = String(input.category || '').trim();
  const severity = String(input.severity || 'medium').trim();

  if (!VALID_INCIDENT_CATS.has(category)) {
    errors.category = 'Select a valid incident category.';
  }
  if (title.length < 3 || title.length > 160) {
    errors.title = 'Incident title must be between 3 and 160 characters.';
  }
  if (description.length < 10 || description.length > 4000) {
    errors.description = 'Provide a description between 10 and 4,000 characters.';
  }
  if (country.length < 2) {
    errors.country = 'Enter the destination country.';
  }
  if (!ISO_DATE_RE.test(incidentDate)) {
    errors.incidentDate = 'Enter a valid incident date (YYYY-MM-DD).';
  } else {
    const today = new Date().toISOString().slice(0, 10);
    if (incidentDate > today) {
      errors.incidentDate = 'Incident date cannot be in the future.';
    }
  }
  if (!['low', 'medium', 'high', 'critical'].includes(severity)) {
    errors.severity = 'Select a valid severity level.';
  }

  return errors;
}

export function validateDocumentUpload({ file, documentName, category }) {
  const errors = {};
  const cleanName = String(documentName || '').trim();

  if (cleanName.length < 2 || cleanName.length > 160) {
    errors.documentName = 'Document name must be between 2 and 160 characters.';
  }
  if (!VALID_DOC_CATS.has(category)) {
    errors.category = 'Select a valid document category.';
  }
  if (!file) {
    errors.file = 'Select a PDF, JPEG, or PNG file to upload.';
  } else {
    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) {
      errors.file = 'Only PDF, JPEG, and PNG files are allowed.';
    }
    if (file.size <= 0 || file.size > MAX_DOCUMENT_SIZE_BYTES) {
      errors.file = `File size must be between 1 byte and ${Math.round(MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024))} MB.`;
    }
  }

  return errors;
}

export function sanitizeStorageFileName(rawName = 'document') {
  const clean = String(rawName || 'document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+/, '');
  return clean.slice(0, 100) || 'document';
}

export function buildUserDocumentPath(userId, originalFileName) {
  const safeName = sanitizeStorageFileName(originalFileName);
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${userId}/${uniquePrefix}-${safeName}`;
}

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function filterEmergencyContacts(contacts = [], { search = '', category = '' } = {}) {
  const q = search.trim().toLowerCase();
  return contacts.filter((c) => {
    if (category && c.category !== category) return false;
    if (q) {
      return [c.country, c.city, c.contact_name, c.category, c.source_name, c.notes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    }
    return true;
  });
}

/**
 * Deterministic, rule-based escalation guidance based on incident category and severity.
 * Never claims to dispatch emergency services or provide AI diagnosis.
 */
export function getEscalationGuidance(category = 'other', severity = 'medium') {
  const urgentBanner =
    severity === 'critical' || severity === 'high' || category === 'medical_emergency' || category === 'theft_robbery' || category === 'harassment_safety';

  const baseSteps = {
    lost_passport: [
      'Ensure you are in a safe location and secure your remaining payment methods and IDs.',
      'Check whether you have a backup copy of your passport bio-page in your Document Vault.',
      'File a lost-document report with local police if required for replacement or insurance.',
      'Contact your country’s nearest embassy or consulate through official government channels to request an emergency travel document.',
    ],
    theft_robbery: [
      'Prioritize your immediate personal safety — move to a populated, well-lit location.',
      'Contact local police directly if you need immediate assistance or an official police report.',
      'Freeze or cancel stolen debit/credit cards immediately via your bank’s official app or hotline.',
      'Save receipts, dates, and reference numbers for travel insurance claims.',
    ],
    medical_emergency: [
      'Contact local emergency medical services directly for immediate urgent care.',
      'Check the Emergency Contacts directory for verified official contacts and your travel insurance policy in the Document Vault.',
      'Use Smart Travel Phrasebook Emergency Mode to communicate symptoms or allergies to local responders.',
    ],
    accident: [
      'Move to safety if possible and call local emergency services directly if anyone is injured.',
      'Document relevant details (date, location, vehicles, witnesses) only when safe to do so.',
      'Notify your travel insurer and, if seriously affected, your embassy or consulate.',
    ],
    tourist_scam: [
      'Disengage safely — avoid escalating confrontations with touts or unlicensed operators.',
      'Keep receipts, menus, screenshots, or booking records for payment disputes.',
      'Review the Fair Price Guide Scam Alerts for category guidance and local reporting steps.',
    ],
    accommodation_issue: [
      'Keep all communication inside your official booking platform and avoid off-platform wire transfers.',
      'Photograph any safety or condition defects with timestamps.',
      'Contact the booking platform’s official dispute desk for relocation or refund assistance.',
    ],
    transport_issue: [
      'Save tickets, PNR numbers, and delay notices from the carrier.',
      'Use official airport/station help desks rather than unsolicited third-party brokers.',
    ],
    harassment_safety: [
      'Move immediately to a public, staffed, or secure area.',
      'Contact local police directly if you feel threatened or unsafe.',
      'Share your live location with a trusted personal contact.',
    ],
    lost_belongings: [
      'Retrace your route and contact the venue, hotel, or transport carrier’s official lost-and-found desk.',
      'File a report if the item is high-value or required for travel insurance.',
    ],
    other: [
      'Record key facts (date, location, parties involved) while fresh.',
      'Contact official local authorities or your booking/insurance provider as appropriate.',
    ],
  };

  const links = [];
  if (category === 'tourist_scam') {
    links.push({ label: 'Open Fair Price Guide Scam Alerts', to: '/modules/fair-price-guide/scams' });
  }
  if (category === 'medical_emergency' || category === 'accident' || category === 'harassment_safety') {
    links.push({ label: 'Open Phrasebook Emergency Mode', to: '/modules/smart-phrasebook/emergency' });
  }
  if (category === 'lost_passport' || category === 'medical_emergency') {
    links.push({ label: 'Open Personal Document Vault', to: '/modules/travel-help-desk/documents' });
  }
  links.push({ label: 'View Emergency Contacts Directory', to: '/modules/travel-help-desk/emergency-contacts' });

  return {
    isUrgent: urgentBanner,
    disclaimer:
      'Important: Traveler Helper Platform does not dispatch police, ambulances, embassies, or live agents. Contact local emergency services directly if you need immediate help.',
    steps: baseSteps[category] || baseSteps.other,
    links,
  };
}
