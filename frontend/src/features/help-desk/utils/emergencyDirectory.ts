/**
 * Verified, bundled offline-first emergency directory for India.
 * Every entry is sourced from an official Government of India portal.
 * Never invent numbers or claim calls are guaranteed to connect.
 */

export type EmergencyScope = 'national' | 'state_dependent';

export type EmergencyServiceCategory =
  | 'police'
  | 'ambulance'
  | 'fire'
  | 'womens_safety'
  | 'cybercrime'
  | 'tourist_assistance'
  | 'railway_assistance'
  | 'tourist_police'
  | 'embassy_consular'
  | 'government_assistance';

export interface VerifiedEmergencyEntry {
  id: string;
  country: string;
  city: string;
  category: EmergencyServiceCategory;
  secondaryCategories?: EmergencyServiceCategory[];
  contact_name: string;
  phone_number: string;
  alternate_number?: string;
  scope: EmergencyScope;
  availability_notes: string;
  description: string;
  quick_guidance: string[];
  languages?: string;
  source_classification: 'official_verified' | 'government_portal' | 'unverified' | 'demo';
  source_name: string;
  source_url: string;
  last_verified_at: string;
  is_primary_sos?: boolean;
  is_bundled_offline: boolean;
}

export const EMERGENCY_DIRECTORY_VERSION = '2027-01-02';

export const BUNDLED_EMERGENCY_DIRECTORY: readonly VerifiedEmergencyEntry[] = Object.freeze([
  {
    id: 'in-erss-112',
    country: 'India',
    city: 'National',
    category: 'police',
    secondaryCategories: ['ambulance', 'fire', 'womens_safety'],
    contact_name: 'National Emergency Response Support System (ERSS)',
    phone_number: '112',
    scope: 'national',
    availability_notes:
      'Pan-India unified emergency number integrating Police (100), Fire (101), Ambulance/Health (108), and Women & Children safety. Operated via state Public Safety Answering Points (PSAPs).',
    description:
      'Single emergency number for immediate police, medical/ambulance, fire, and personal safety emergencies across India.',
    quick_guidance: [
      'Call 112 immediately for life-threatening emergencies.',
      'Share your exact landmark, city, or GPS coordinates from the Location panel.',
      'On most smartphones, pressing the power button 3 times rapidly triggers the emergency SOS shortcut.',
    ],
    languages: 'Hindi, English & regional state languages',
    source_classification: 'official_verified',
    source_name: 'Ministry of Home Affairs (MHA) — ERSS',
    source_url: 'https://www.mha.gov.in/',
    last_verified_at: '2027-01-02',
    is_primary_sos: true,
    is_bundled_offline: true,
  },
  {
    id: 'in-whl-181',
    country: 'India',
    city: 'State-specific (excl. West Bengal)',
    category: 'womens_safety',
    contact_name: 'Women Helpline (WHL)',
    phone_number: '181',
    scope: 'state_dependent',
    availability_notes:
      'State-dependent: Operational 24x7 toll-free in all States and Union Territories except West Bengal (per Ministry of Women and Child Development). Use 112 for immediate emergencies anywhere in India.',
    description:
      '24x7 toll-free emergency and non-emergency support for women facing violence or distress, linked with One Stop Centres (OSC) and ERSS-112.',
    quick_guidance: [
      'Move to a public, well-lit, or staffed location if you feel unsafe.',
      'If in West Bengal or unable to reach 181, dial 112 immediately.',
      'Share your current location link with a trusted personal emergency contact.',
    ],
    languages: 'Hindi, English & regional languages (varies by state)',
    source_classification: 'official_verified',
    source_name: 'Ministry of Women and Child Development (WCD)',
    source_url: 'https://www.wcd.gov.in/',
    last_verified_at: '2027-01-02',
    is_bundled_offline: true,
  },
  {
    id: 'in-cyber-1930',
    country: 'India',
    city: 'National',
    category: 'cybercrime',
    contact_name: 'National Cyber Crime Helpline',
    phone_number: '1930',
    scope: 'national',
    availability_notes:
      'National toll-free helpline operated by Indian Cyber Crime Coordination Centre (I4C), MHA, for immediate reporting of online financial fraud.',
    description:
      'Report UPI fraud, unauthorized card/bank transfers, phishing, and online financial scams immediately to help authorities freeze siphoned funds.',
    quick_guidance: [
      'Call 1930 immediately after an unauthorized financial transaction.',
      'Notify your bank or card issuer right away to block cards/UPI access.',
      'Save transaction IDs, screenshots, sender numbers, and timestamps for cybercrime.gov.in.',
    ],
    languages: 'Hindi, English & regional languages',
    source_classification: 'official_verified',
    source_name: 'Indian Cyber Crime Coordination Centre (I4C) — cybercrime.gov.in',
    source_url: 'https://www.cybercrime.gov.in/',
    last_verified_at: '2027-01-02',
    is_bundled_offline: true,
  },
  {
    id: 'in-tourism-1363',
    country: 'India',
    city: 'National',
    category: 'tourist_assistance',
    secondaryCategories: ['government_assistance'],
    contact_name: 'Tourist Helpline (Ministry of Tourism)',
    phone_number: '1363',
    alternate_number: '1800-11-1363',
    scope: 'national',
    availability_notes:
      '24x7 toll-free multi-lingual helpline (365 days a year). Accessible via short code 1363 or toll-free 1800-11-1363.',
    description:
      'Travel guidance, tourist distress support, and coordination with local authorities for domestic and international travellers in India.',
    quick_guidance: [
      'Use 1363 for tourist distress, guidance, or assistance finding official local help.',
      'For urgent crime, injury, or life safety emergencies, dial 112 first.',
      'Keep your booking reference, hotel address, and passport copy ready.',
    ],
    languages: '12 languages (Hindi, English, Arabic, French, German, Italian, Japanese, Korean, Mandarin, Portuguese, Russian, Spanish)',
    source_classification: 'official_verified',
    source_name: 'Ministry of Tourism, Government of India',
    source_url: 'https://tourism.gov.in/',
    last_verified_at: '2027-01-02',
    is_bundled_offline: true,
  },
  {
    id: 'in-rail-139',
    country: 'India',
    city: 'National (Indian Railways)',
    category: 'railway_assistance',
    contact_name: 'Indian Railways Helpline (RailMadad)',
    phone_number: '139',
    scope: 'national',
    availability_notes:
      '24x7 unified railway helpline (replaces legacy 182 security helpline). Accessible via basic feature phones via voice call or SMS.',
    description:
      'Single window for railway security, medical assistance, complaints, PNR status, and passenger enquiries on Indian Railways.',
    quick_guidance: [
      'Press 1 immediately for Security or Medical Assistance.',
      'Press 4 for general complaints or * to speak with an executive.',
      'Keep your train number, coach/berth, and PNR ready when calling.',
    ],
    languages: '12 languages',
    source_classification: 'official_verified',
    source_name: 'Indian Railways — RailMadad',
    source_url: 'https://railmadad.indianrailways.gov.in/',
    last_verified_at: '2027-01-02',
    is_bundled_offline: true,
  },
]);

/**
 * Strips any unsafe characters to produce a valid RFC 3966 `tel:` URI.
 * Returns null if no dialable digits exist.
 */
export function buildTelHref(phoneNumber: string | null | undefined): string | null {
  if (!phoneNumber) return null;
  const sanitized = String(phoneNumber).replace(/[^\d+]/g, '');
  if (!/\d{3,}/.test(sanitized)) return null;
  return `tel:${sanitized}`;
}

/**
 * Merges live Supabase emergency_contacts records with the bundled offline directory.
 * Ensures core verified numbers (112, 181, 1930, 1363, 139) remain accessible offline
 * or if the remote query fails. Deduplicates by normalized country + phone_number.
 */
export function mergeEmergencyContacts(
  remoteContacts: ReadonlyArray<Partial<VerifiedEmergencyEntry>> = [],
  bundled: ReadonlyArray<VerifiedEmergencyEntry> = BUNDLED_EMERGENCY_DIRECTORY
): VerifiedEmergencyEntry[] {
  const result: VerifiedEmergencyEntry[] = [];
  const seen = new Set<string>();

  const makeKey = (country?: string, phone?: string | null, name?: string) =>
    `${String(country || '').trim().toLowerCase()}::${String(phone || '').replace(/[^\d+]/g, '') || String(name || '').trim().toLowerCase()}`;

  // Bundled entries first so primary SOS ordering and verified metadata stay predictable.
  for (const entry of bundled) {
    const key = makeKey(entry.country, entry.phone_number, entry.contact_name);
    seen.add(key);
    result.push(entry);
  }

  for (const row of remoteContacts) {
    if (!row || !row.contact_name || !row.country) continue;
    const key = makeKey(row.country, row.phone_number, row.contact_name);
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      id: String(row.id || `remote-${result.length}`),
      country: String(row.country),
      city: String(row.city || 'National'),
      category: (row.category || 'government_assistance') as EmergencyServiceCategory,
      contact_name: String(row.contact_name),
      phone_number: String(row.phone_number || ''),
      alternate_number: row.alternate_number ? String(row.alternate_number) : undefined,
      scope: row.scope === 'state_dependent' ? 'state_dependent' : 'national',
      availability_notes: String(row.availability_notes || (row as { notes?: string }).notes || ''),
      description: String(row.description || (row as { notes?: string }).notes || ''),
      quick_guidance: Array.isArray(row.quick_guidance) ? row.quick_guidance.map(String) : [],
      languages: row.languages ? String(row.languages) : undefined,
      source_classification:
        row.source_classification === 'official_verified' ||
        row.source_classification === 'government_portal' ||
        row.source_classification === 'demo'
          ? row.source_classification
          : 'unverified',
      source_name: String(row.source_name || 'Official source'),
      source_url: String(row.source_url || ''),
      last_verified_at: String(row.last_verified_at || ''),
      is_primary_sos: Boolean(row.is_primary_sos),
      is_bundled_offline: false,
    });
  }

  return result;
}

export function filterDirectoryEntries(
  entries: ReadonlyArray<VerifiedEmergencyEntry>,
  {
    search = '',
    category = '',
    scope = '',
  }: { search?: string; category?: string; scope?: string } = {}
): VerifiedEmergencyEntry[] {
  const q = search.trim().toLowerCase();
  return entries.filter((entry) => {
    if (category) {
      const matchesPrimary = entry.category === category;
      const matchesSecondary = Boolean(entry.secondaryCategories?.includes(category as EmergencyServiceCategory));
      if (!matchesPrimary && !matchesSecondary) return false;
    }
    if (scope && entry.scope !== scope) return false;
    if (q) {
      const hay = [
        entry.country,
        entry.city,
        entry.contact_name,
        entry.phone_number,
        entry.alternate_number,
        entry.description,
        entry.availability_notes,
        entry.source_name,
        entry.category,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    }
    return true;
  });
}
