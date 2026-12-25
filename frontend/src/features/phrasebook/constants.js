export const PHRASE_CATEGORIES = [
  { slug: 'greetings', name: 'Greetings', description: 'Polite hellos, apologies, and everyday courtesy.' },
  { slug: 'food', name: 'Food', description: 'Ordering, bills, dietary restrictions, and food allergies.' },
  { slug: 'transport', name: 'Transport', description: 'Taxis, meters, trains, buses, and airport transfers.' },
  { slug: 'accommodation', name: 'Accommodation', description: 'Check-in, luggage storage, Wi-Fi, and room requests.' },
  { slug: 'shopping', name: 'Shopping', description: 'Prices, card payments, receipts, and bargaining.' },
  { slug: 'directions', name: 'Directions', description: 'Stations, maps, landmarks, and finding your way.' },
  { slug: 'medical', name: 'Medical', description: 'Doctors, pharmacies, medicine, and medical allergies.' },
  { slug: 'emergency', name: 'Emergency', description: 'Urgent help, police, accidents, and lost passports.' },
  { slug: 'general', name: 'General Conversation', description: 'Language barriers, clarifying, and polite requests.' },
];

export const TRAVEL_CONTEXTS = [
  { id: 'airport', label: 'Airport' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'restaurant', label: 'Restaurant' },
  { id: 'public_transport', label: 'Public Transport' },
  { id: 'hospital', label: 'Hospital / Pharmacy' },
];

export const EMERGENCY_TYPES = [
  { id: 'medical', label: 'Medical Assistance' },
  { id: 'accident', label: 'Accident' },
  { id: 'lost_passport', label: 'Lost Passport' },
  { id: 'police', label: 'Police Assistance' },
  { id: 'lost_belongings', label: 'Lost Belongings' },
  { id: 'emergency_accommodation', label: 'Emergency Accommodation' },
];

export const SEARCH_SUGGESTIONS = [
  'allergy',
  'passport',
  'doctor',
  'meter',
  'bill',
  'station',
  'police',
];

export function getReviewBadgeMeta(translation) {
  const status = translation?.review_status || 'unverified';
  if (status === 'reviewed') {
    return { variant: 'success', label: 'Human reviewed' };
  }
  if (status === 'pending_review') {
    return { variant: 'warning', label: 'Pending review' };
  }
  if (status === 'needs_revision') {
    return { variant: 'danger', label: 'Needs revision' };
  }
  return { variant: 'warning', label: 'Unverified' };
}
