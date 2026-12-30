import { Skeleton, SkeletonRegion, SkeletonTableHeader } from '@/components/ui/skeleton'

interface ClientTableSkeletonProps {
  rows?: number
}

export function ClientTableSkeleton({ rows = 10 }: ClientTableSkeletonProps) {
  return (
    <SkeletonRegion label="Loading clients" className="flex flex-col divide-y divide-border">
      <SkeletonTableHeader columns={7} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-md overflow-hidden p-md">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
    </SkeletonRegion>
  )
}
