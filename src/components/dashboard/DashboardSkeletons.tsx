import { Skeleton, SkeletonRegion } from '@/components/ui/skeleton'

/** Spend / Inflow pair, as laid out by `FinancialSnapshotCard`. */
export function SnapshotSkeleton() {
  return (
    <SkeletonRegion
      label="Loading financial snapshot"
      className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-2 sm:divide-x sm:divide-y-0"
    >
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-sm p-lg">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-11 w-48 max-w-full" />
        </div>
      ))}
    </SkeletonRegion>
  )
}

/** Tiles shaped like `AccountCard`. */
export function AccountCardsSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label} className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-md">
          <div className="mb-md flex items-center gap-sm">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex flex-col gap-xs">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="mb-md h-3 w-32" />
          <Skeleton className="mb-sm h-4 w-24" />
          <Skeleton className="mb-md h-10 w-1/2" />
          <div className="border-t border-border pt-sm">
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  )
}

// The queue and recent-transactions panels sit on bg-muted, the default
// skeleton colour, so their blocks use the next surface step to stay visible.

export function ResolutionQueueSkeleton() {
  return (
    <SkeletonRegion
      label="Loading resolution queue"
      className="flex flex-col divide-y divide-border"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex flex-col gap-sm p-md">
          <Skeleton className="h-3 w-24 bg-surface-selected" />
          <Skeleton className="h-4 w-4/5 bg-surface-selected" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20 bg-surface-selected" />
            <Skeleton className="h-7 w-20 bg-surface-selected" />
          </div>
        </div>
      ))}
    </SkeletonRegion>
  )
}

export function RecentTransactionsSkeleton() {
  return (
    <SkeletonRegion label="Loading recent transactions" className="divide-y divide-border">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-md px-md py-sm">
          <Skeleton className="h-4 w-16 bg-surface-selected" />
          <Skeleton className="h-4 w-24 bg-surface-selected" />
          <Skeleton className="h-4 flex-1 bg-surface-selected" />
          <Skeleton className="h-4 w-20 bg-surface-selected" />
          <Skeleton className="h-4 w-16 bg-surface-selected" />
        </div>
      ))}
    </SkeletonRegion>
  )
}
