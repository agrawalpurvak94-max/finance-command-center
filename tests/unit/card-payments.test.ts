import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { accountStatementsService } from '@/services/account-statements.service'
import { cardPaymentProgressFor } from '@/domain/CardPayment'
import type { StatementPaymentTotal } from '@/domain/CardPayment'
import type { AccountStatementTile } from '@/domain/AccountStatements'

/**
 * Recorded credit-card payments reducing a statement's outstanding figure.
 *
 * Kept in its own file rather than appended to
 * `account-statements.service.test.ts` so the payment rules can be read as one
 * story, and so the pre-payment expectations in that file stay visible as the
 * baseline these build on (every service function keeps its single-argument
 * behaviour when no payments exist).
 */

/** Matches the sibling suite's pinned instant so `statementDate` stays inside STALE_STATEMENT_DAYS. */
const NOW = new Date('2026-09-17T12:00:00Z')

function tile(overrides: Partial<AccountStatementTile> = {}): AccountStatementTile {
  return {
    id: 'card-1',
    kind: 'credit_card',
    accountType: 'Credit Card',
    name: 'HDFC Bank Credit Card',
    institutionName: 'HDFC Bank',
    maskedNumber: '•••• 1581',
    cardProduct: 'Infinia',
    accountHolder: 'Purvak Agrawal',
    hasStatement: true,
    statementId: 'stmt-1',
    statementPeriodLabel: '2026-08-06 – 2026-09-05',
    statementDate: '2026-09-05',
    dueDate: '2026-09-25',
    totalDebits: 10000,
    totalCredits: 0,
    closingBalance: 20000,
    minimumDue: 2000,
    statementTotalAmountDue: 20000,
    transactionsExtracted: 12,
    ...overrides,
  }
}

function total(statementId: string, totalPaid: number, paymentCount = 1): StatementPaymentTotal {
  return { statementId, totalPaid, paymentCount }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('cardPaymentProgressFor', () => {
  it('reports nothing paid when no payments exist', () => {
    expect(cardPaymentProgressFor(20000, undefined)).toEqual({
      statementTotalAmountDue: 20000,
      amountPaid: 0,
      outstanding: 20000,
      isPaidInFull: false,
      paymentCount: 0,
    })
  })

  it('reduces outstanding by a partial payment', () => {
    const progress = cardPaymentProgressFor(20000, total('stmt-1', 5000))
    expect(progress.outstanding).toBe(15000)
    expect(progress.isPaidInFull).toBe(false)
  })

  it('clamps an overpayment at zero rather than going negative', () => {
    const progress = cardPaymentProgressFor(20000, total('stmt-1', 25000))
    expect(progress.outstanding).toBe(0)
    expect(progress.isPaidInFull).toBe(true)
  })

  it('does not call a statement that billed nothing "paid"', () => {
    expect(cardPaymentProgressFor(0, undefined).isPaidInFull).toBe(false)
  })
})

describe('getCreditCardPaymentSummary with payments', () => {
  it('leaves the headline gross when nothing has been paid', () => {
    const summary = accountStatementsService.getCreditCardPaymentSummary([tile()], [])
    expect(summary.totalAmountDue).toBe(20000)
    expect(summary.minimumAmountDue).toBe(2000)
  })

  it('shows the reduced amount for a partially paid statement', () => {
    const summary = accountStatementsService.getCreditCardPaymentSummary(
      [tile()],
      [total('stmt-1', 5000)],
    )
    expect(summary.totalAmountDue).toBe(15000)
    // 5,000 paid already covers the 2,000 minimum.
    expect(summary.minimumAmountDue).toBe(0)
  })

  it('keeps a remaining minimum when the payment is below it', () => {
    const summary = accountStatementsService.getCreditCardPaymentSummary(
      [tile()],
      [total('stmt-1', 500)],
    )
    expect(summary.totalAmountDue).toBe(19500)
    expect(summary.minimumAmountDue).toBe(1500)
  })

  it('excludes a fully paid statement from both money headlines and the due count', () => {
    const summary = accountStatementsService.getCreditCardPaymentSummary(
      [tile()],
      [total('stmt-1', 20000)],
    )
    expect(summary.totalAmountDue).toBe(0)
    expect(summary.minimumAmountDue).toBe(0)
    expect(summary.cardsWithDue).toBe(0)
    expect(summary.nextDueDate).toBeNull()
  })

  it('moves nextDueDate to the next unsettled card once the earliest is paid', () => {
    const tiles = [
      tile({ id: 'card-1', statementId: 'stmt-1', dueDate: '2026-09-20' }),
      tile({ id: 'card-2', statementId: 'stmt-2', dueDate: '2026-09-28' }),
    ]
    const summary = accountStatementsService.getCreditCardPaymentSummary(tiles, [
      total('stmt-1', 20000),
    ])
    expect(summary.nextDueDate).toBe('2026-09-28')
    expect(summary.totalAmountDue).toBe(20000)
  })
})

describe('getUpcomingCardPayments with payments', () => {
  it('keeps a fully paid card visible, marked paid, at zero outstanding', () => {
    const [row] = accountStatementsService.getUpcomingCardPayments(
      [tile()],
      [total('stmt-1', 20000)],
    )
    expect(row).toBeDefined()
    expect(row.isPaidInFull).toBe(true)
    expect(row.amount).toBe(0)
    expect(row.amountPaid).toBe(20000)
    // The bank's own figure is never rewritten by a payment.
    expect(row.statementTotalAmountDue).toBe(20000)
  })

  it('sorts every paid card below every unpaid one, whatever the due dates say', () => {
    const tiles = [
      // Paid, but the most overdue date in the set — must still sort last.
      tile({ id: 'paid-overdue', statementId: 'stmt-paid', dueDate: '2026-09-01' }),
      tile({ id: 'due-later', statementId: 'stmt-later', dueDate: '2026-09-30' }),
      tile({ id: 'due-sooner', statementId: 'stmt-sooner', dueDate: '2026-09-20' }),
    ]
    const rows = accountStatementsService.getUpcomingCardPayments(tiles, [
      total('stmt-paid', 20000),
    ])
    expect(rows.map((r) => r.tileId)).toEqual(['due-sooner', 'due-later', 'paid-overdue'])
  })

  it('shows the reduced amount on a partially paid row', () => {
    const [row] = accountStatementsService.getUpcomingCardPayments(
      [tile()],
      [total('stmt-1', 7500)],
    )
    expect(row.amount).toBe(12500)
    expect(row.isPaidInFull).toBe(false)
    expect(row.statementId).toBe('stmt-1')
  })

  it('still excludes a card that was billed nothing', () => {
    const rows = accountStatementsService.getUpcomingCardPayments(
      [tile({ statementTotalAmountDue: 0 })],
      [],
    )
    expect(rows).toHaveLength(0)
  })
})

describe('getAccountIntelligenceInsights with payments', () => {
  it('drops a settled card from the highest-outstanding insight', () => {
    const tiles = [
      tile({
        id: 'card-1',
        statementId: 'stmt-1',
        name: 'Big Card',
        statementTotalAmountDue: 50000,
      }),
      tile({
        id: 'card-2',
        statementId: 'stmt-2',
        name: 'Small Card',
        statementTotalAmountDue: 9000,
      }),
    ]
    const insights = accountStatementsService.getAccountIntelligenceInsights(tiles, [
      total('stmt-1', 50000),
    ])
    const highest = insights.find((i) => i.id === 'highest-outstanding-card')
    expect(highest?.title).toContain('Small Card')
  })

  it('omits obligation insights entirely once everything is settled', () => {
    const insights = accountStatementsService.getAccountIntelligenceInsights(
      [tile()],
      [total('stmt-1', 20000)],
    )
    expect(insights.find((i) => i.id === 'highest-outstanding-card')).toBeUndefined()
    expect(insights.find((i) => i.id === 'upcoming-payment-concentration')).toBeUndefined()
  })
})
