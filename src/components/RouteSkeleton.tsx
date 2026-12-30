import { PageContainer } from '@/layouts/PageContainer'
import { AnalyticsPageSkeleton } from '@/components/analytics/AnalyticsPageSkeleton'
import { AccountCardsSkeleton, SnapshotSkeleton } from '@/components/dashboard/DashboardSkeletons'
import {
  Skeleton,
  SkeletonKpiCard,
  SkeletonRegion,
  SkeletonTableHeader,
} from '@/components/ui/skeleton'

export type RouteSkeletonVariant =
  'dashboard' | 'analytics' | 'table' | 'summary-table' | 'split' | 'cards'

function TableBlock() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <SkeletonTableHeader />
      <div className="divide-y divide-border">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="p-md">
            <Skeleton className="h-6 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

function KpiRow() {
  return (
    <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <SkeletonKpiCard key={i} />
      ))}
    </div>
  )
}

function RouteBody({ variant }: { variant: RouteSkeletonVariant }) {
  switch (variant) {
    case 'dashboard':
      return (
        <>
          <SnapshotSkeleton />
          <AccountCardsSkeleton label="Loading accounts" />
        </>
      )
    case 'analytics':
      return <AnalyticsPageSkeleton />
    case 'table':
      return (
        <>
          <Skeleton className="h-9 w-96 max-w-full" />
          <TableBlock />
        </>
      )
    case 'summary-table':
      return (
        <>
          <KpiRow />
          <TableBlock />
        </>
      )
    case 'split':
      return (
        <>
          <KpiRow />
          <div className="flex flex-col gap-lg xl:flex-row">
            <div className="min-w-0 flex-1">
              <TableBlock />
            </div>
            <Skeleton className="h-96 w-full shrink-0 rounded-lg xl:w-105" />
          </div>
        </>
      )
    case 'cards':
      return (
        <>
          <KpiRow />
          <AccountCardsSkeleton label="Loading accounts" />
        </>
      )
  }
}

/** Shown inside the app shell while a lazy route's code is downloading. */
export function RouteSkeleton({ variant }: { variant: RouteSkeletonVariant }) {
  return (
    <PageContainer>
      <SkeletonRegion label="Loading page" className="flex flex-col gap-lg">
        <div className="flex flex-col gap-sm">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <RouteBody variant={variant} />
      </SkeletonRegion>
    </PageContainer>
  )
}
