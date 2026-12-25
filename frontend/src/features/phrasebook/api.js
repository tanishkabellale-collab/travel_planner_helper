import { apiRequest } from '../../services/apiClient';

export function fetchPhrasebookMeta(signal) {
  return apiRequest('/phrasebook/meta', { signal });
}

export function fetchPhrases(filters = {}, signal) {
  const params = new URLSearchParams();
  if (filters.language) params.set('language', filters.language);
  if (filters.category) params.set('category', filters.category);
  if (filters.formality) params.set('formality', filters.formality);
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.emergencyOnly) params.set('emergencyOnly', 'true');
  if (filters.bookmarkedOnly) params.set('bookmarkedOnly', 'true');
  if (filters.customOnly) params.set('customOnly', 'true');

  const query = params.toString();
  return apiRequest(`/phrasebook/phrases${query ? `?${query}` : ''}`, { signal });
}

export function createPhrase(payload) {
  return apiRequest('/phrasebook/phrases', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePhrase(id, payload) {
  return apiRequest(`/phrasebook/phrases/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function togglePhraseBookmark(id, isBookmarked) {
  return apiRequest(`/phrasebook/phrases/${id}/bookmark`, {
    method: 'PATCH',
    body: JSON.stringify({ isBookmarked }),
  });
}

export function deletePhrase(id) {
  return apiRequest(`/phrasebook/phrases/${id}`, {
    method: 'DELETE',
  });
}
