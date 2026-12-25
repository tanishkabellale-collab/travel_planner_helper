import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { ShowLocalModal } from '../components/ShowLocalModal';
import { listLocalFavorites } from '../offline/indexedDb';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function FavoritesPage() {
  const state = usePhrasebookState();
  const [items, setItems] = useState([]);

  useEffect(() => {
    listLocalFavorites()
      .then((rows) => setItems(rows))
      .catch(() => setItems([]));
  }, [state.favoriteKeys]);

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Saved</Badge>}
        title="Favorite Phrases"
        description="Your bookmarked phrases are cached locally in IndexedDB for instant offline access and sync with Supabase when signed in."
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No favorite phrases saved yet"
          description="Tap the bookmark icon on any phrase card to keep it handy here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <PhraseItemCard
              key={item.key}
              phrase={item.phrase}
              languageCode={item.language_code}
              isFavorite
              isSpeaking={state.speakingId === item.phrase_id}
              collections={state.collections}
              onSpeak={state.speak}
              onShowLocal={state.openShowLocal}
              onToggleFavorite={state.toggleFavorite}
              onAddToCollection={state.addToCollection}
            />
          ))}
        </div>
      )}

      <ShowLocalModal
        phrase={state.showLocalPhrase}
        isSpeaking={Boolean(state.showLocalPhrase && state.speakingId === state.showLocalPhrase.id)}
        onSpeak={state.speak}
        onClose={() => state.setShowLocalPhrase(null)}
      />
    </PhrasebookShell>
  );
}
