import { useMemo, useState } from 'react';
import { Compass, MapPin, Plus, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { ITINERARY_CATEGORIES } from '../constants';
import { generateRuleBasedPlanTips } from '../utils/planner';

const PRIORITY_META = {
  must_visit: { label: 'Must visit', variant: 'danger' },
  optional: { label: 'Optional', variant: 'brand' },
  alternative: { label: 'Alternative', variant: 'warning' },
  visited: { label: 'Already visited', variant: 'success' },
};

export function DestinationIntelligenceCard({
  trip,
  attractions = [],
  onSaveAttraction,
  onUpdatePriority,
  onDeleteAttraction,
}) {
  const [filterPriority, setFilterPriority] = useState('all');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('sightseeing');
  const [priority, setPriority] = useState('must_visit');
  const [duration, setDuration] = useState('90');
  const [tags, setTags] = useState('');

  const tips = useMemo(() => generateRuleBasedPlanTips(trip), [trip]);

  const visibleAttractions = useMemo(
    () =>
      filterPriority === 'all'
        ? attractions
        : attractions.filter((a) => a.priority === filterPriority),
    [attractions, filterPriority]
  );

  function handleAdd(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveAttraction({
      id: `attr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      location: location.trim(),
      category,
      priority,
      estimated_duration_min: Number(duration) > 0 ? Number(duration) : undefined,
      tags: tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setName('');
    setLocation('');
    setTags('');
  }

  return (
    <div className="space-y-6">
      {/* Rule-Based Trip Planning Assistant */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
              Trip Planning Assistant
            </CardTitle>
            <Badge variant="neutral">Rule-Based (No AI)</Badge>
          </div>
          <CardDescription>
            Deterministic pacing, budget, transport, and stay suggestions based strictly on your entered trip preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-400">
                  {tip.category}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tip.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {tip.detail}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Saved Attractions Organizer */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-700 dark:text-brand-400" aria-hidden="true" />
                Destination Intelligence &amp; Saved Attractions
              </CardTitle>
              <CardDescription>
                Organize places to visit by priority, category, duration, and custom tags.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'must_visit', 'optional', 'alternative', 'visited'].map((key) => (
                <Button
                  key={key}
                  size="sm"
                  variant={filterPriority === key ? 'primary' : 'secondary'}
                  onClick={() => setFilterPriority(key)}
                >
                  {key === 'all' ? `All (${attractions.length})` : PRIORITY_META[key].label}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form
            onSubmit={handleAdd}
            className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end dark:border-slate-800 dark:bg-slate-800/40"
          >
            <Input
              label="Attraction / Place"
              required
              placeholder="e.g. Arashiyama Bamboo Grove"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Area / Location"
              placeholder="District or street"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {ITINERARY_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {Object.entries(PRIORITY_META).map(([val, meta]) => (
                <option key={val} value={val}>
                  {meta.label}
                </option>
              ))}
            </Select>
            <Input
              label="Duration (min)"
              type="number"
              min="10"
              step="10"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Save
            </Button>
            <div className="sm:col-span-2 lg:col-span-6">
              <Input
                label="Tags (comma-separated, optional)"
                placeholder="morning, scenic, photography"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
          </form>

          {visibleAttractions.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No saved attractions in this group"
              description="Add places you want to explore and tag them as Must visit, Optional, Alternative, or Already visited."
              className="py-8"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleAttractions.map((attr) => {
                const meta = PRIORITY_META[attr.priority] || PRIORITY_META.optional;
                return (
                  <div
                    key={attr.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <Badge variant="neutral" className="capitalize">{attr.category}</Badge>
                        {attr.estimated_duration_min && (
                          <span className="text-[11px] text-slate-500">
                            ~{attr.estimated_duration_min} min
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{attr.name}</p>
                      {attr.location && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{attr.location}</p>
                      )}
                      {attr.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {attr.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <select
                        aria-label={`Change priority for ${attr.name}`}
                        value={attr.priority}
                        onChange={(e) => onUpdatePriority(attr.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {Object.entries(PRIORITY_META).map(([val, m]) => (
                          <option key={val} value={val}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        aria-label={`Delete ${attr.name}`}
                        onClick={() => onDeleteAttraction(attr.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
