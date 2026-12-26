import { apiRequest } from '../../services/apiClient';

export function fetchLanguages(destination = '', signal) {
  const params = new URLSearchParams();
  if (destination.trim()) params.set('destination', destination.trim());
  const q = params.toString();
  return apiRequest(`/v1/languages${q ? `?${q}` : ''}`, { signal });
}

export function fetchPhrases(filters = {}, signal) {
  const params = new URLSearchParams();
  if (filters.language) params.set('language', filters.language);
  if (filters.category) params.set('category', filters.category);
  if (filters.context) params.set('context', filters.context);
  if (filters.emergency_type) params.set('emergency_type', filters.emergency_type);
  if (filters.allergy_only) params.set('allergy_only', 'true');
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.page_size) params.set('page_size', String(filters.page_size));
  const q = params.toString();
  return apiRequest(`/v1/phrases${q ? `?${q}` : ''}`, { signal });
}

export function searchPhrases(query, filters = {}, signal) {
  const params = new URLSearchParams({ q: query.trim() });
  if (filters.language) params.set('language', filters.language);
  if (filters.category) params.set('category', filters.category);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.page_size) params.set('page_size', String(filters.page_size));
  return apiRequest(`/v1/phrases/search?${params.toString()}`, { signal });
}

export function fetchPhraseById(phraseId, languageCode = '', signal) {
  const params = new URLSearchParams();
  if (languageCode) params.set('language', languageCode);
  const q = params.toString();
  return apiRequest(`/v1/phrases/${phraseId}${q ? `?${q}` : ''}`, { signal });
}

export function downloadLanguagePack(languageCode, signal) {
  return apiRequest(`/v1/phrase-packs/${languageCode}`, { signal });
}

export function fetchFavorites(token, signal) {
  return apiRequest('/v1/users/favorites', {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function addFavorite(token, phraseId, languageCode) {
  return apiRequest('/v1/users/favorites', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ phrase_id: phraseId, language_code: languageCode }),
  });
}

export function removeFavorite(token, phraseId, languageCode) {
  const params = new URLSearchParams();
  if (languageCode) params.set('language', languageCode);
  const q = params.toString();
  return apiRequest(`/v1/users/favorites/${phraseId}${q ? `?${q}` : ''}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function fetchCollections(token, signal) {
  return apiRequest('/v1/users/collections', {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function createCollection(token, payload) {
  return apiRequest('/v1/users/collections', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(payload),
  });
}

export function addPhraseToCollection(token, collectionId, phraseId, languageCode) {
  return apiRequest(`/v1/users/collections/${collectionId}/phrases`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ phrase_id: phraseId, language_code: languageCode }),
  });
}

export function removePhraseFromCollection(token, collectionId, phraseId, languageCode) {
  const params = new URLSearchParams();
  if (languageCode) params.set('language', languageCode);
  const q = params.toString();
  return apiRequest(`/v1/users/collections/${collectionId}/phrases/${phraseId}${q ? `?${q}` : ''}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function deleteCollection(token, collectionId) {
  return apiRequest(`/v1/users/collections/${collectionId}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function fetchRecentPhrases(token, signal) {
  return apiRequest('/v1/users/recent', {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function recordRecentPhrase(token, payload) {
  return apiRequest('/v1/users/recent', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(payload),
  });
}

export function fetchOfflinePackRecords(token, signal) {
  return apiRequest('/v1/users/offline-packs', {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export function upsertOfflinePackRecord(token, payload) {
  return apiRequest('/v1/users/offline-packs', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(payload),
  });
}

export function removeOfflinePackRecord(token, languageCode) {
  return apiRequest(`/v1/users/offline-packs/${languageCode}`, {
    method: 'DELETE',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}
