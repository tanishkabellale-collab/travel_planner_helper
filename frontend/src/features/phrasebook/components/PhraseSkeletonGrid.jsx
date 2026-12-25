import { Card, CardContent } from '../../../components/ui/Card';

export function PhraseSkeletonGrid({ count = 4 }) {
  return (
    <div aria-busy="true" aria-label="Loading phrases" className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index}>
          <CardContent className="animate-pulse space-y-3 pt-5 pb-5">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="flex gap-2 pt-2">
              <div className="h-8 w-18 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-8 w-18 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
