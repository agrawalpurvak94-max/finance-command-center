import { Skeleton, SkeletonRegion, SkeletonTableHeader } from '@/components/ui/skeleton'

interface CategoryTableSkeletonProps {
  rows?: number
}

export function CategoryTableSkeleton({ rows = 10 }: CategoryTableSkeletonProps) {
  return (
    <SkeletonRegion label="Loading categories" className="flex flex-col divide-y divide-border">
      <SkeletonTableHeader columns={7} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-md overflow-hidden px-md py-sm">
          <Skeleton className="size-8 shrink-0 rounded" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-4 w-16" />
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </SkeletonRegion>
  )
}
