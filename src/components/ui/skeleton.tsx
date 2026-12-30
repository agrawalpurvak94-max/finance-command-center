import { cn } from '@/lib/utils'

/** Placeholder block. Decorative: wrap groups in `SkeletonRegion` to announce loading. */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-muted motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

interface SkeletonRegionProps extends React.ComponentProps<'div'> {
  /** Announced to screen readers, e.g. "Loading clients". */
  label: string
}

/** One announced, busy loading region around any number of `Skeleton` blocks. */
function SkeletonRegion({ label, className, ...props }: SkeletonRegionProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn('animate-in fade-in duration-200 motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

/** Shaped like `KPICard`: caps label over a large value. */
function SkeletonKpiCard({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card p-md', className)}>
      <Skeleton className="h-3 w-24 max-w-full" />
      <Skeleton className="mt-sm h-8 w-32 max-w-full" />
    </div>
  )
}

const BAR_HEIGHTS = ['h-2/5', 'h-3/5', 'h-1/2', 'h-4/5', 'h-2/3', 'h-full', 'h-3/4', 'h-1/2']

/** Shaped like `ChartCard`: title, subtitle and a plot area of bars. */
function SkeletonChartCard({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col rounded-xl border border-border bg-card p-lg', className)}>
      <Skeleton className="h-4 w-40 max-w-full" />
      <Skeleton className="mt-sm h-3 w-56 max-w-full" />
      <div className="mt-lg flex min-h-0 flex-1 items-end gap-sm">
        {BAR_HEIGHTS.map((height, i) => (
          <Skeleton key={i} className={cn('flex-1 rounded-sm', height)} />
        ))}
      </div>
    </div>
  )
}

/** Shaped like a data table's header row. */
function SkeletonTableHeader({ columns = 6 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-md border-b border-border px-md py-sm">
      {Array.from({ length: columns }, (_, i) => (
        <Skeleton key={i} className="h-3 flex-1" />
      ))}
    </div>
  )
}

export { Skeleton, SkeletonRegion, SkeletonKpiCard, SkeletonChartCard, SkeletonTableHeader }
