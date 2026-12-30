import {
  Skeleton,
  SkeletonChartCard,
  SkeletonKpiCard,
  SkeletonRegion,
} from '@/components/ui/skeleton'

/** The two KPI tiers of `AnalyticsKpiGrid`. */
export function AnalyticsKpiSkeleton() {
  return (
    <SkeletonRegion label="Loading key figures" className="mb-lg flex flex-col gap-sm">
      <div className="grid grid-cols-2 gap-sm sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <SkeletonKpiCard key={i} />
        ))}
      </div>
      <Skeleton className="h-3 w-32" />
      <div className="grid grid-cols-2 gap-sm sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonKpiCard key={i} />
        ))}
      </div>
    </SkeletonRegion>
  )
}

export function AnalyticsChartSkeleton({ className }: { className?: string }) {
  return (
    <SkeletonRegion label="Loading chart">
      <SkeletonChartCard className={className} />
    </SkeletonRegion>
  )
}

export function AnalyticsPageSkeleton() {
  return (
    <div className="flex flex-col gap-lg">
      <Skeleton className="h-16 w-full rounded-xl" />
      <AnalyticsKpiSkeleton />
      <div className="grid grid-cols-1 gap-lg lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AnalyticsChartSkeleton className="h-96" />
        </div>
        <AnalyticsChartSkeleton className="h-96" />
      </div>
      <div className="grid grid-cols-1 gap-lg lg:grid-cols-2">
        <AnalyticsChartSkeleton className="h-80" />
        <AnalyticsChartSkeleton className="h-80" />
      </div>
    </div>
  )
}
