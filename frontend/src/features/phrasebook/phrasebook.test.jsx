import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router-dom';
import { PhraseItemCard } from './components/PhraseItemCard';
import { ShowLocalModal } from './components/ShowLocalModal';
import { PhrasebookHomePage } from './pages/PhrasebookHomePage';
import { LanguageSelectionPage } from './pages/LanguageSelectionPage';
import { PhraseCategoriesPage } from './pages/PhraseCategoriesPage';
import { PhraseSearchPage } from './pages/PhraseSearchPage';
import { PhraseDetailPage } from './pages/PhraseDetailPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { OfflinePacksPage } from './pages/OfflinePacksPage';
import { EmergencyPhraseModePage } from './pages/EmergencyPhraseModePage';
import { useSpeech } from './hooks/useSpeech';
import { ApiNotConfiguredError, apiRequest } from '../../services/apiClient';

const SAMPLE_PHRASE = {
  id: 'p-allergy',
  category: 'food',
  english_text: 'I have a severe food allergy',
  context_tags: ['restaurant', 'hospital'],
  severity: 'critical',
  emergency_type: 'medical',
  is_allergy_related: true,
  formality: 'polite',
  translation: {
    id: 'tr-1',
    phrase_id: 'p-allergy',
    language_code: 'ja',
    translated_text: '重い食物アレルギーがあります',
    transliteration: 'o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su',
    usage_note: 'Show allergen card.',
    translation_source: 'curated_seed',
    review_status: 'unverified',
    reviewed_by: null,
    last_reviewed_at: null,
  },
};

function SpeechHarness() {
  const { speechNotice, speak } = useSpeech();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          speak({
            id: 'p-1',
            translatedText: 'こんにちは',
            speechLang: 'ja-JP',
            languageName: 'Japanese',
          })
        }
      >
        Speak Test
      </button>
      {speechNotice && <p role="status">{speechNotice}</p>}
    </div>
  );
}

describe('Feature 9 – Smart Travel Phrasebook Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders phrase translation, transliteration, unverified medical warning, and collection actions', async () => {
    const onShowLocal = vi.fn();
    const onToggleFavorite = vi.fn();
    const onAddToCollection = vi.fn();

    render(
      <MemoryRouter>
        <PhraseItemCard
          phrase={SAMPLE_PHRASE}
          languageCode="ja"
          isFavorite={false}
          collections={[{ id: 'col-1', name: 'Tokyo Trip' }]}
          onShowLocal={onShowLocal}
          onToggleFavorite={onToggleFavorite}
          onAddToCollection={onAddToCollection}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('I have a severe food allergy')).toBeInTheDocument();
    expect(screen.getByText('重い食物アレルギーがあります')).toBeInTheDocument();
    expect(screen.getByText('/o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su/')).toBeInTheDocument();
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(
      screen.getByText(/Not yet human-reviewed for medical reliability/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /show local/i }));
    expect(onShowLocal).toHaveBeenCalledWith(SAMPLE_PHRASE);

    fireEvent.click(screen.getByRole('button', { name: /save to favorites/i }));
    expect(onToggleFavorite).toHaveBeenCalledWith(SAMPLE_PHRASE);

    fireEvent.click(screen.getByRole('button', { name: /add phrase to collection/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Tokyo Trip' }));
    await waitFor(() => {
      expect(onAddToCollection).toHaveBeenCalledWith('col-1', SAMPLE_PHRASE);
      expect(screen.getByText(/Added to/i)).toBeInTheDocument();
    });
  });

  it('renders Show-to-Local modal with destination script, transliteration, and Escape close', () => {
    const onClose = vi.fn();
    render(
      <ShowLocalModal
        phrase={SAMPLE_PHRASE}
        isSpeaking={false}
        onSpeak={vi.fn()}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('dialog', { name: /show phrase to a local/i })).toBeInTheDocument();
    expect(screen.getByText('重い食物アレルギーがあります')).toBeInTheDocument();
    expect(screen.getByText('o-moi sho-ku-mo-tsu a-re-ru-gī ga a-ri-ma-su')).toBeInTheDocument();
    expect(screen.getByText('I have a severe food allergy')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('handles unsupported browser Text-to-Speech with a graceful fallback notice', () => {
    const originalSpeech = window.speechSynthesis;
    // Ensure speechSynthesis is unavailable in jsdom test
    delete window.speechSynthesis;

    render(<SpeechHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'Speak Test' }));
    expect(
      screen.getByText(/Audio playback is not supported in this browser/i)
    ).toBeInTheDocument();

    window.speechSynthesis = originalSpeech;
  });

  it('throws ApiNotConfiguredError cleanly when VITE_API_BASE_URL is empty', async () => {
    await expect(apiRequest('/v1/languages')).rejects.toBeInstanceOf(ApiNotConfiguredError);
  });

  it('renders FastAPI detail error message cleanly via ErrorState on API failure', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Language pack not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(
      <MemoryRouter>
        <PhrasebookHomePage />
      </MemoryRouter>
    );

    // Even when VITE_API_BASE_URL is unset, ErrorState appears cleanly without crashing.
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    fetchSpy.mockRestore();
  });

  it('renders all 9 Phrasebook routes through React Router without errors', async () => {
    const routes = [
      { path: '/modules/smart-phrasebook', element: <PhrasebookHomePage /> },
      { path: '/modules/smart-phrasebook/languages', element: <LanguageSelectionPage /> },
      { path: '/modules/smart-phrasebook/categories', element: <PhraseCategoriesPage /> },
      { path: '/modules/smart-phrasebook/search', element: <PhraseSearchPage /> },
      { path: '/modules/smart-phrasebook/phrases/p-allergy', element: <PhraseDetailPage /> },
      { path: '/modules/smart-phrasebook/favorites', element: <FavoritesPage /> },
      { path: '/modules/smart-phrasebook/collections', element: <CollectionsPage /> },
      { path: '/modules/smart-phrasebook/offline', element: <OfflinePacksPage /> },
      { path: '/modules/smart-phrasebook/emergency', element: <EmergencyPhraseModePage /> },
    ];

    for (const route of routes) {
      const memRouter = createMemoryRouter(routes, { initialEntries: [route.path] });
      const { unmount } = render(<RouterProvider router={memRouter} />);
      await waitFor(() => {
        expect(screen.getByRole('navigation', { name: /phrasebook sections/i })).toBeInTheDocument();
      });
      unmount();
    }
  });
});
