import { Landmark, CreditCard } from 'lucide-react'
import type { TransactionAccount } from '@/domain/Account'

/**
 * The account's own last 4, used only where `last4` is missing or partial.
 *
 * Statement line items sometimes carry no card number (11 rows) or only the
 * final two digits (212 rows, e.g. `XX15`), while the row's account record
 * holds the full number — which is why the drawer has always shown a number
 * the table did not.
 *
 * Substituting is safe here for two independently checked reasons, not by
 * assumption:
 *  - No statement in the data carries more than one distinct line-level
 *    card, so there is no supplementary card to misattribute a line to.
 *  - For a partial value, the fallback is used ONLY when the account's
 *    number ends with the digits the statement did expose. Measured: XX15 ->
 *    3115, XX76 -> 3476, XX26 -> 2426 all agree; XX80's account has no
 *    number at all, so it keeps showing `•••• 80` rather than borrowing one.
 *
 * If the digits ever disagree, the known digits are shown and the fallback
 * is discarded — never a number belonging to a different card.
 */
export function resolveLast4(last4: string | null, fallback: string | null): string | null {
  const known = last4 ? last4.replace(/\D/g, '') : ''
  const full = fallback ? fallback.replace(/\D/g, '') : ''
  if (known.length >= 4) return known
  if (!known) return full || null
  return full.length > known.length && full.endsWith(known) ? full : known
}

interface BankCardIdentityProps {
  /** Null is tolerated but does not occur in `statement_transactions` today. */
  bankName: string | null
  last4: string | null
  /** See `resolveLast4`. Omit where `last4` is already authoritative. */
  fallbackLast4?: string | null
  /** Shown before the mask, e.g. `VISA •••• 1868`. Statements have no network. */
  network?: string | null
  /** Omit for a text-only cell; statement tables are too narrow to spend width on it. */
  kind?: 'credit_card' | 'bank_account'
}

/**
 * The one bank/card identity cell. Used by the Transactions table and drawer,
 * the merchant review drawer, and Statement Explorer — do not write another.
 */
export function BankCardIdentity({
  bankName,
  last4,
  fallbackLast4,
  network,
  kind,
}: BankCardIdentityProps) {
  const Icon = kind === 'credit_card' ? CreditCard : Landmark
  const digits = resolveLast4(last4, fallbackLast4 ?? null)

  return (
    <div className="flex items-center gap-xs">
      {kind && <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-body-sm font-medium text-foreground" title={bankName ?? ''}>
          {bankName ?? '—'}
        </span>
        <span className="font-mono text-[11px] tracking-wide text-muted-foreground tabular-nums">
          {digits ? (
            <>
              {network ? `${network} ` : ''}
              <span aria-hidden="true">•••• </span>
              <span className="sr-only">card ending </span>
              {digits}
            </>
          ) : (
            <>
              <span aria-hidden="true">—</span>
              <span className="sr-only">card number not available</span>
            </>
          )}
        </span>
      </div>
    </div>
  )
}

interface AccountCellProps {
  account: TransactionAccount
}

export function AccountCell({ account }: AccountCellProps) {
  return (
    <BankCardIdentity
      bankName={account.bankName}
      last4={account.last4}
      network={account.kind === 'credit_card' ? account.cardNetwork : null}
      kind={account.kind === 'credit_card' ? 'credit_card' : 'bank_account'}
    />
  )
}
