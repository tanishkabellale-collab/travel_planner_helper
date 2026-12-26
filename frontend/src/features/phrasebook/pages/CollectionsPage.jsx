import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, FolderHeart, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { PhraseItemCard } from '../components/PhraseItemCard';
import { ShowLocalModal } from '../components/ShowLocalModal';
import {
  createCollection,
  deleteCollection,
  removePhraseFromCollection,
} from '../api';
import {
  deleteLocalCollection,
  listLocalCollections,
  removePhraseFromLocalCollection,
  saveLocalCollection,
} from '../offline/indexedDb';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function CollectionsPage() {
  const state = usePhrasebookState();
  const [collections, setCollections] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  async function refresh() {
    const rows = await listLocalCollections().catch(() => []);
    setCollections(rows);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Collection name must be at least 2 characters.');
      return;
    }
    setError('');
    const saved = await saveLocalCollection({
      name: name.trim(),
      description: description.trim(),
      items: [],
    });
    const token = localStorage.getItem('thp_access_token');
    if (token) {
      createCollection(token, {
        name: name.trim(),
        description: description.trim(),
      }).catch(() => {});
    }
    setCollections((prev) => [saved, ...prev]);
    setExpandedId(saved.id);
    setName('');
    setDescription('');
  }

  async function handleDeleteCollection(id) {
    await deleteLocalCollection(id);
    const token = localStorage.getItem('thp_access_token');
    if (token) {
      deleteCollection(token, id).catch(() => {});
    }
    setCollections((prev) => prev.filter((c) => c.id !== id));
    if (expandedId === id) setExpandedId(null);
    await state.refreshCollections();
  }

  async function handleRemovePhrase(collectionId, phraseId, languageCode) {
    await removePhraseFromLocalCollection(collectionId, phraseId, languageCode);
    const token = localStorage.getItem('thp_access_token');
    if (token) {
      removePhraseFromCollection(token, collectionId, phraseId, languageCode).catch(() => {});
    }
    await refresh();
    await state.refreshCollections();
  }

  return (
    <PhrasebookShell
      selectedLanguage={state.selectedLanguage}
      onLanguageChange={state.setSelectedLanguage}
      languages={state.languages}
    >
      <PageHeader
        badge={<Badge variant="brand">Custom Collections</Badge>}
        title="Phrase Collections"
        description="Create custom trip or topic collections, add phrases from any phrasebook view, and access them offline."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create a new collection</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} noValidate className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <Input
                label="Collection name"
                placeholder="e.g., Tokyo Food & Allergies"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={error}
                required
              />
            </div>
            <div className="sm:col-span-5">
              <Input
                label="Description"
                placeholder="Optional note"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="flex items-end sm:col-span-3">
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {collections.length === 0 ? (
        <EmptyState
          icon={FolderHeart}
          title="No custom collections yet"
          description="Create your first collection above, then use the folder icon on any phrase card to add phrases to it."
        />
      ) : (
        <div className="space-y-4">
          {collections.map((col) => {
            const isExpanded = expandedId === col.id;
            const items = col.items || [];
            return (
              <Card key={col.id}>
                <CardContent className="space-y-4 pt-5 pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {col.name}
                        </h2>
                        <Badge variant="neutral">{col.phrase_count || items.length} phrases</Badge>
                      </div>
                      {col.description && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                          {col.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setExpandedId(isExpanded ? null : col.id)}
                      >
                        {isExpanded ? (
                          <>
                            Hide phrases
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            View phrases
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${col.name}`}
                        onClick={() => handleDeleteCollection(col.id)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                      {items.length === 0 ? (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          No phrases added to this collection yet. Use the folder icon on any phrase card to add phrases here.
                        </p>
                      ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                          {items.map((entry) => (
                            <div key={`${entry.phrase.id}:${entry.language_code}`} className="space-y-2">
                              <PhraseItemCard
                                phrase={entry.phrase}
                                languageCode={entry.language_code}
                                isFavorite={state.favoriteKeys.has(
                                  `${entry.phrase.id}:${entry.language_code}`
                                )}
                                isSpeaking={state.speakingId === entry.phrase.id}
                                onSpeak={state.speak}
                                onShowLocal={state.openShowLocal}
                                onToggleFavorite={state.toggleFavorite}
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  handleRemovePhrase(col.id, entry.phrase.id, entry.language_code)
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                                Remove from collection
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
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
