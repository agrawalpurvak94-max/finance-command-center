import type { UseQueryResult } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import { AccountCardsSkeleton } from '@/components/dashboard/DashboardSkeletons'
import { QueryBoundary } from '@/components/QueryBoundary'
import { EmptyState } from '@/components/EmptyState'
import { AccountCard } from '@/components/dashboard/AccountCard'
import type { ConnectedAccount } from '@/domain/Account'

interface AccountsWidgetProps {
  title: string
  query: UseQueryResult<ConnectedAccount[]>
  emptyIcon: LucideIcon
  emptyTitle: string
  emptyDescription: string
  emptyActionHref: string
  emptyActionLabel: string
  onOpenAccount: (account: ConnectedAccount) => void
}

export function AccountsWidget({
  title,
  query,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyActionHref,
  emptyActionLabel,
  onOpenAccount,
}: AccountsWidgetProps) {
  return (
    <section className="mb-xl">
      <h2 className="mb-md flex items-center gap-sm text-headline-sm font-semibold text-foreground">
        {title}
        <span className="h-px flex-1 bg-border" />
      </h2>
      <QueryBoundary
        query={query}
        skeleton={<AccountCardsSkeleton label={`Loading ${title.toLowerCase()}`} />}
        isEmpty={(data) => data.length === 0}
        empty={
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={{ label: emptyActionLabel, href: emptyActionHref }}
          />
        }
      >
        {(accounts) => (
          <div className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((account) => (
              <AccountCard key={account.id} account={account} onOpen={onOpenAccount} />
            ))}
          </div>
        )}
      </QueryBoundary>
    </section>
  )
}
