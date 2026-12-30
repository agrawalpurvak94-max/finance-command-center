import { Skeleton, SkeletonRegion, SkeletonTableHeader } from '@/components/ui/skeleton'

interface StatementTransactionTableSkeletonProps {
  rows?: number
}

/**
 * Shaped like `StatementTransactionTable`: checkbox, date, merchant avatar +
 * name, card, description, category select, client select, Biz/Pers toggle,
 * debit, credit and confidence. Deliberately mirrors the real column widths so
 * the table does not jump when data arrives.
 */
export function StatementTransactionTableSkeleton({
  rows = 12,
}: StatementTransactionTableSkeletonProps) {
  return (
    <SkeletonRegion
      label="Loading statement transactions"
      className="flex flex-col divide-y divide-border"
    >
      <SkeletonTableHeader columns={10} />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-md overflow-hidden p-md">
          {/* date */}
          <Skeleton className="h-4 w-14 shrink-0" />
          {/* merchant: avatar + name */}
          <Skeleton className="size-7 shrink-0 rounded" />
          <Skeleton className="h-4 w-28 shrink-0" />
          {/* card: bank name over masked digits, matching BankCardIdentity */}
          <div className="flex w-32 shrink-0 flex-col gap-xs">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-2.5 w-16" />
          </div>
          {/* description */}
          <Skeleton className="h-4 min-w-0 flex-1" />
          {/* category + client selects */}
          <Skeleton className="hidden h-8 w-28 shrink-0 rounded-md lg:block" />
          <Skeleton className="hidden h-8 w-28 shrink-0 rounded-md xl:block" />
          {/* biz/pers toggle */}
          <Skeleton className="h-6 w-12 shrink-0 rounded-full" />
          {/* debit / credit */}
          <Skeleton className="h-4 w-16 shrink-0" />
          {/* confidence */}
          <Skeleton className="h-4 w-12 shrink-0" />
        </div>
      ))}
    </SkeletonRegion>
  )
}

/**
 * Whole-page skeleton for Statement Explorer's single-statement mode: the
 * statement summary card, the filter toolbar, then the transaction table.
 * Replaces three bare grey rectangles that gave no sense of the layout.
 */
export function StatementExplorerDetailSkeleton() {
  return (
    <SkeletonRegion label="Loading statement" className="flex flex-col gap-lg">
      {/* summary card: title + a row of figures */}
      <div className="rounded-xl border border-border bg-card p-lg">
        <Skeleton className="h-4 w-48 max-w-full" />
        <Skeleton className="mt-sm h-3 w-64 max-w-full" />
        <div className="mt-lg grid grid-cols-2 gap-md sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <Skeleton className="h-3 w-20 max-w-full" />
              <Skeleton className="mt-xs h-6 w-24 max-w-full" />
            </div>
          ))}
        </div>
      </div>

      {/* filter toolbar */}
      <div className="flex flex-wrap items-center gap-sm">
        <Skeleton className="h-9 w-64 max-w-full rounded-md" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-28 rounded-md" />
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card">
        <StatementTransactionTableSkeleton rows={10} />
      </div>
    </SkeletonRegion>
  )
}
