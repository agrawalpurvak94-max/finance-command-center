import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import { cardPaymentRepository } from '@/services/card-payments.service'
import type { CardPaymentCreateInput, StatementPaymentTotal } from '@/domain/CardPayment'

/**
 * Per-statement payment rollup for the whole portfolio.
 *
 * Deliberately a SEPARATE query from `useAccountStatementTiles` rather than
 * folded into it: statements are immutable once parsed, payments change every
 * time the owner records one, and keeping them apart means recording a payment
 * invalidates only this key — the tile list (which fans out one statement
 * request per account) is never refetched for it.
 */
export function useCardPaymentTotals() {
  return useQuery({
    queryKey: queryKeys.cardPayments.totals,
    queryFn: () => cardPaymentRepository.listStatementTotals(),
  })
}

/** Payment history for one statement — the drawer's list. Idle until a statement is selected. */
export function useStatementCardPayments(statementId: string | null) {
  return useQuery({
    queryKey: queryKeys.cardPayments.byStatement(statementId ?? 'none'),
    queryFn: () => cardPaymentRepository.listByStatement(statementId as string),
    enabled: !!statementId,
  })
}

/**
 * Records one payment, with an optimistic bump of the rollup so the headline
 * figures and the row's "Paid" state react immediately.
 *
 * Only the two `card-payments` keys are touched. Nothing invalidates
 * `account-statements` — a payment does not change any statement's own
 * figures, so refetching the tile list would re-run one statement query per
 * account to learn nothing.
 */
export function useRecordCardPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CardPaymentCreateInput) => cardPaymentRepository.create(input),
    onMutate: async (input) => {
      if (!input.statementId) return { previousTotals: undefined }
      await queryClient.cancelQueries({ queryKey: queryKeys.cardPayments.totals })
      const previousTotals = queryClient.getQueryData<StatementPaymentTotal[]>(
        queryKeys.cardPayments.totals,
      )
      if (previousTotals) {
        const statementId = input.statementId
        const existing = previousTotals.find((t) => t.statementId === statementId)
        queryClient.setQueryData<StatementPaymentTotal[]>(
          queryKeys.cardPayments.totals,
          existing
            ? previousTotals.map((t) =>
                t.statementId === statementId
                  ? {
                      ...t,
                      totalPaid: t.totalPaid + input.amount,
                      paymentCount: t.paymentCount + 1,
                    }
                  : t,
              )
            : [...previousTotals, { statementId, totalPaid: input.amount, paymentCount: 1 }],
        )
      }
      return { previousTotals }
    },
    onError: (_error, _input, context) => {
      // Put the real figures back — an optimistic reduction that survived a
      // failed write would hide an obligation the owner still owes.
      if (context?.previousTotals) {
        queryClient.setQueryData(queryKeys.cardPayments.totals, context.previousTotals)
      }
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cardPayments.totals })
      if (input.statementId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.cardPayments.byStatement(input.statementId),
        })
      }
    },
  })
}

/** Removes a mis-entered payment, restoring the outstanding figure it had reduced. */
export function useDeleteCardPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string; statementId: string }) => cardPaymentRepository.delete(id),
    onSettled: (_data, _error, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cardPayments.totals })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cardPayments.byStatement(variables.statementId),
      })
    },
  })
}
