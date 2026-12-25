import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { getModuleBySlug } from './registry';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { NotFoundPage } from '../pages/NotFoundPage';

export function ModulePlaceholderPage() {
  const { slug } = useParams();
  const moduleInfo = getModuleBySlug(slug);

  if (!moduleInfo) {
    return <NotFoundPage />;
  }

  const Icon = moduleInfo.icon;

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{moduleInfo.category}</Badge>
            <Badge variant="warning">{moduleInfo.statusLabel}</Badge>
          </div>
        }
        title={moduleInfo.title}
        description={moduleInfo.description}
        actions={
          <Button as={Link} to="/dashboard" variant="secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All modules
          </Button>
        }
      />

      <EmptyState
        icon={Construction}
        title="Module not implemented yet"
        description="This route and navigation shell are ready so the platform stays modular. Feature logic, data models, and API integrations for this module will be built in a dedicated phase."
        action={
          <Button as={Link} to="/dashboard">
            Return to dashboard
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-start gap-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${moduleInfo.accentClass}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <CardTitle>Planned scope</CardTitle>
            <CardDescription>
              Isolated directory reserved at{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                frontend/src/features/{moduleInfo.featureDir}/
              </code>
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2.5 sm:grid-cols-3">
            {moduleInfo.plannedCapabilities.map((item) => (
              <li
                key={item}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
              >
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
