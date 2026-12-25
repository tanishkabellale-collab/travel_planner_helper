import { useEffect, useState } from 'react';
import { FolderHeart, Plus } from 'lucide-react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { PhrasebookShell } from '../components/PhrasebookShell';
import { createCollection } from '../api';
import { listLocalCollections, saveLocalCollection } from '../offline/indexedDb';
import { usePhrasebookState } from '../hooks/usePhrasebookState';

export function CollectionsPage() {
  const state = usePhrasebookState();
  const [collections, setCollections] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    listLocalCollections()
      .then(setCollections)
      .catch(() => setCollections([]));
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
    });
    const token = localStorage.getItem('thp_access_token');
    if (token) {
      createCollection(token, {
        name: name.trim(),
        description: description.trim(),
      }).catch(() => {});
    }
    setCollections((prev) => [saved, ...prev]);
    setName('');
    setDescription('');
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
        description="Group phrases into custom trip or topic collections."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create a new collection</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-12">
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
          description="Create your first collection above to organize phrases for your trip."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((col) => (
            <Card key={col.id}>
              <CardContent className="space-y-2 pt-5 pb-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {col.name}
                  </h2>
                  <Badge variant="neutral">{col.phrase_count || 0} phrases</Badge>
                </div>
                {col.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">{col.description}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PhrasebookShell>
  );
}
