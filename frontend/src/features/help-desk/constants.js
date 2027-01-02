export const HELP_DESK_NAV_ITEMS = Object.freeze([
  { to: '/modules/travel-help-desk', label: 'Overview', end: true },
  { to: '/modules/travel-help-desk/emergency-contacts', label: 'Emergency Contacts' },
  { to: '/modules/travel-help-desk/report', label: 'Report Incident' },
  { to: '/modules/travel-help-desk/documents', label: 'Document Vault' },
]);

export const EMERGENCY_CATEGORIES = Object.freeze([
  { value: 'police', label: 'Police & ERSS' },
  { value: 'ambulance', label: 'Ambulance & Medical' },
  { value: 'fire', label: 'Fire Services' },
  { value: 'womens_safety', label: "Women's Safety" },
  { value: 'cybercrime', label: 'Cybercrime & Fraud' },
  { value: 'tourist_assistance', label: 'Tourist Assistance' },
  { value: 'railway_assistance', label: 'Railway Assistance' },
  { value: 'tourist_police', label: 'Tourist Police' },
  { value: 'embassy_consular', label: 'Embassy & Consular' },
  { value: 'government_assistance', label: 'Government Travel Assistance' },
]);

export const EMERGENCY_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(EMERGENCY_CATEGORIES.map((c) => [c.value, c.label]))
);

export const INCIDENT_CATEGORIES = Object.freeze([
  { value: 'lost_passport', label: 'Lost passport or documents' },
  { value: 'theft_robbery', label: 'Theft or robbery' },
  { value: 'medical_emergency', label: 'Medical emergency' },
  { value: 'accident', label: 'Accident' },
  { value: 'tourist_scam', label: 'Tourist scam or overcharging' },
  { value: 'accommodation_issue', label: 'Accommodation problem' },
  { value: 'transport_issue', label: 'Transport problem' },
  { value: 'harassment_safety', label: 'Harassment or personal safety' },
  { value: 'lost_belongings', label: 'Lost belongings' },
  { value: 'other', label: 'Other travel-related issue' },
]);

export const INCIDENT_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(INCIDENT_CATEGORIES.map((c) => [c.value, c.label]))
);

export const INCIDENT_SEVERITIES = Object.freeze([
  { value: 'low', label: 'Low', variant: 'neutral' },
  { value: 'medium', label: 'Medium', variant: 'warning' },
  { value: 'high', label: 'High', variant: 'danger' },
  { value: 'critical', label: 'Critical', variant: 'danger' },
]);

export const INCIDENT_STATUS_META = Object.freeze({
  submitted: { label: 'Submitted', variant: 'brand' },
  under_review: { label: 'Under review', variant: 'warning' },
  awaiting_information: { label: 'Awaiting information', variant: 'warning' },
  escalated: { label: 'Escalated', variant: 'danger' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'neutral' },
});

export const DOCUMENT_CATEGORIES = Object.freeze([
  { value: 'passport', label: 'Passport' },
  { value: 'visa', label: 'Visa' },
  { value: 'flight_tickets', label: 'Flight tickets' },
  { value: 'hotel_bookings', label: 'Hotel bookings' },
  { value: 'travel_insurance', label: 'Travel insurance' },
  { value: 'identity_documents', label: 'Identity documents' },
  { value: 'emergency_documents', label: 'Emergency documents' },
  { value: 'other', label: 'Other' },
]);

export const DOCUMENT_CATEGORY_MAP = Object.freeze(
  Object.fromEntries(DOCUMENT_CATEGORIES.map((c) => [c.value, c.label]))
);

export const ALLOWED_DOCUMENT_MIME_TYPES = Object.freeze([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const CONTACT_SOURCE_META = Object.freeze({
  official_verified: { label: 'Official verified', variant: 'success' },
  government_portal: { label: 'Government portal', variant: 'brand' },
  unverified: { label: 'Unverified', variant: 'warning' },
  demo: { label: 'DEMO (not live)', variant: 'warning' },
});

/**
 * Official government directory portals only (no invented telephone numbers).
 * Travellers are directed here whenever country-specific verified phone entries
 * have not yet been populated in Supabase `public.emergency_contacts`.
 */
export const OFFICIAL_PORTAL_LINKS = Object.freeze([
  {
    country: 'Global / India Consular',
    label: 'Ministry of External Affairs — Consular Services',
    url: 'https://www.mea.gov.in/',
    note: 'Check official embassy/mission listings for your destination country.',
  },
  {
    country: 'United States',
    label: 'U.S. Department of State — Travel Advisories & Embassies',
    url: 'https://travel.state.gov/',
    note: 'Official consular directory and emergency assistance guidance.',
  },
  {
    country: 'United Kingdom',
    label: 'UK FCDO — Foreign Travel Advice',
    url: 'https://www.gov.uk/foreign-travel-advice',
    note: 'Country-by-country local emergency and embassy contacts.',
  },
  {
    country: 'European Union',
    label: 'EU Emergency Number 112 Information Portal',
    url: 'https://digital-strategy.ec.europa.eu/en/policies/112',
    note: 'Official documentation of emergency access across EU member states.',
  },
]);
