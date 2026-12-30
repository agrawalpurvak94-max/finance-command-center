import { Landmark, CreditCard } from 'lucide-react'
import type { TransactionAccount } from '@/domain/Account'

/**
 * Only the digits genuinely known.
 *
 * 212 statement rows hold partially-unmasked values like `XX15`, where the
 * statement itself exposed just the final two digits (RBL 151 rows, SBI 61).
 * Rendering those verbatim gives `•••• XX15`, which reads as if "XX" were
 * part of the number. Never pads and never substitutes a placeholder digit:
 * a card number that is partly invented is worse than a shorter one.
 */
function knownDigits(last4: string): string | null {
  const digits = last4.replace(/\D/g, '')
  return digits.length > 0 ? digits : null
}

interface BankCardIdentityProps {
  /** Null is tolerated but does not occur in `statement_transactions` today. */
  bankName: string | null
  last4: string | null
  /** Shown before the mask, e.g. `VISA •••• 1868`. Statements have no network. */
  network?: string | null
  /** Omit for a text-only cell; statement tables are too narrow to spend width on it. */
  kind?: 'credit_card' | 'bank_account'
}

/**
 * The one bank/card identity cell. Used by the Transactions table and drawer,
 * the merchant review drawer, and Statement Explorer — do not write another.
 */
export function BankCardIdentity({ bankName, last4, network, kind }: BankCardIdentityProps) {
  const Icon = kind === 'credit_card' ? CreditCard : Landmark
  const digits = last4 ? knownDigits(last4) : null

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
