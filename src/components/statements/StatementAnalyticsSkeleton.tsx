import {
  Skeleton,
  SkeletonChartCard,
  SkeletonKpiCard,
  SkeletonRegion,
} from '@/components/ui/skeleton'

/** Shaped like the Statement Analytics summary strip: a row of KPI figures. */
export function StatementAnalyticsSummarySkeleton() {
  return (
    <SkeletonRegion
      label="Loading statement summary"
      className="grid grid-cols-2 gap-md lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <SkeletonKpiCard key={i} />
      ))}
    </SkeletonRegion>
  )
}

/** Shaped like a chart panel: title, subtitle and a plot area, not a grey slab. */
export function StatementAnalyticsChartSkeleton({ className }: { className?: string }) {
  return (
    <SkeletonRegion label="Loading chart">
      <SkeletonChartCard className={className ?? 'h-96'} />
    </SkeletonRegion>
  )
}

/**
 * Shaped like the ranked lists (top merchants / categories): a title then
 * rows of label + value, so the panel reads as a list while it loads.
 */
export function StatementAnalyticsListSkeleton({
  rows = 6,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <SkeletonRegion
      label="Loading breakdown"
      className={className ?? 'flex h-80 flex-col rounded-xl border border-border bg-card p-lg'}
    >
      <Skeleton className="h-4 w-40 max-w-full" />
      <Skeleton className="mt-sm h-3 w-56 max-w-full" />
      <div className="mt-lg flex flex-1 flex-col justify-between">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-md">
            <Skeleton className="size-6 shrink-0 rounded" />
            <Skeleton className="h-3 min-w-0 flex-1" />
            <Skeleton className="h-3 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </SkeletonRegion>
  )
}
