import type { UpcomingCardPayment } from '@/domain/AccountStatements'

/**
 * Credit-card payments the owner records by hand (`public.card_payments`).
 *
 * This is a THIRD ledger, deliberately separate from both `transactions`
 * (email alerts) and `statement_transactions` (statement line items), and it
 * is never summed with either. A statement's own figures are immutable once
 * Workflow D has written them — `statement_total_amount_due` is what the bank
 * billed for that cycle and must keep saying so. What changes over time is
 * how much of that bill has been settled, and that is what these rows record.
 *
 * Outstanding is therefore always DERIVED, never stored:
 *
 *   outstanding = statement_total_amount_due - SUM(card_payments.amount)
 *
 * A payment may carry no `statementId` (money paid against the card rather
 * than against a specific cycle). Such rows are kept and visible, but they
 * cannot reduce a statement's outstanding figure, because there is nothing
 * to attribute them to — see `StatementPaymentTotal`, which only aggregates
 * statement-linked rows.
 */
export interface CardPaymentRecord {
  readonly id: string
  readonly accountId: string
  /** Null when the payment was not attributed to a specific statement cycle. */
  readonly statementId: string | null
  readonly amount: number
  /** Postgres `date` ("YYYY-MM-DD") — never a timestamp, so it can't be shifted a day by the viewer's timezone. */
  readonly paidOn: string
  readonly method: string | null
  readonly note: string | null
  readonly createdAt: string
}

export interface CardPaymentCreateInput {
  readonly accountId: string
  readonly statementId: string | null
  readonly amount: number
  readonly paidOn: string
  readonly method: string | null
  readonly note: string | null
}

/**
 * Per-statement payment rollup — one row per statement that has at least one
 * payment attributed to it. Aggregated in the repository rather than by a SQL
 * view only because no view exists for this table yet and this module is not
 * authorised to add a migration; the shape is deliberately view-like so it can
 * be swapped for one without touching anything above the repository.
 */
export interface StatementPaymentTotal {
  readonly statementId: string
  readonly totalPaid: number
  readonly paymentCount: number
}

/**
 * How much of one statement's bill is settled.
 *
 * `outstanding` is clamped at zero: an overpayment reduces the bill to nil,
 * it never turns into a negative obligation that would quietly subtract from
 * the portfolio headline and hide a real debt on another card.
 */
export interface CardPaymentProgress {
  /** The bank's own figure for the cycle — unchanged by payments. */
  readonly statementTotalAmountDue: number
  readonly amountPaid: number
  /** `max(0, statementTotalAmountDue - amountPaid)`. */
  readonly outstanding: number
  readonly isPaidInFull: boolean
  readonly paymentCount: number
}

/**
 * An upcoming payment row carrying its settlement progress.
 *
 * `amount` (inherited from `UpcomingCardPayment`) is the OUTSTANDING figure,
 * not the original bill — every surface that shows "what do I owe" shows the
 * reduced number. The original stays available as
 * `statementTotalAmountDue` so a partially-paid row can show both.
 *
 * A fully-paid row is still present in this list. It is never dropped: a card
 * that vanishes is indistinguishable from a card that was never tracked, so a
 * settled card stays visible, marked paid, and sorted last.
 */
export type UpcomingCardPaymentWithProgress = UpcomingCardPayment &
  CardPaymentProgress & {
    /** Needed to attribute a new payment to the right cycle; null when the tile's latest statement has no id (never happens for a tile that reached this list, but the type stays honest). */
    readonly statementId: string | null
  }

/**
 * Suggested methods for the record-payment form. Free text in the database on
 * purpose — this list is a convenience, not a constraint, so an unusual
 * method never blocks recording a real payment.
 */
export const CARD_PAYMENT_METHODS = [
  'UPI',
  'Net Banking',
  'Auto-debit',
  'IMPS / NEFT',
  'Debit Card',
  'Cheque',
  'Cash',
  'Other',
] as const

export type CardPaymentMethod = (typeof CARD_PAYMENT_METHODS)[number]

/** Settlement progress for one statement, given the rollup for every statement. */
export function cardPaymentProgressFor(
  statementTotalAmountDue: number,
  total: StatementPaymentTotal | undefined,
): CardPaymentProgress {
  const amountPaid = total?.totalPaid ?? 0
  const outstanding = Math.max(0, statementTotalAmountDue - amountPaid)
  return {
    statementTotalAmountDue,
    amountPaid,
    outstanding,
    // Guarded against a zero bill: a statement that billed nothing is not
    // "paid", it simply had nothing to pay, and must not be presented as a
    // settled obligation.
    isPaidInFull: statementTotalAmountDue > 0 && outstanding === 0,
    paymentCount: total?.paymentCount ?? 0,
  }
}
