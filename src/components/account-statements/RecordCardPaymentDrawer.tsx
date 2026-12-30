import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, useReducedMotion } from 'motion/react'
import { AlertTriangle, BadgeCheck, Check, History, Loader2, Trash2, Wallet } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getInstitutionIdentity } from '@/lib/institutionIdentity'
import { cn } from '@/lib/utils'
import { formatINR } from '@/utils/currency'
import { formatStatementDate } from '@/lib/statementDate'
import {
  useDeleteCardPayment,
  useRecordCardPayment,
  useStatementCardPayments,
} from '@/hooks/useCardPayments'
import { CARD_PAYMENT_METHODS } from '@/domain/CardPayment'
import type { UpcomingCardPaymentWithProgress } from '@/domain/CardPayment'

interface RecordCardPaymentDrawerProps {
  /** The payment row the drawer was opened from, or null when closed. */
  payment: UpcomingCardPaymentWithProgress | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const NO_METHOD_VALUE = '__unspecified__'

/** Today in the viewer's own calendar, as a `date`-column string — never `toISOString()`, which would hand back yesterday for anyone east of UTC after midnight. */
function todayDateInputValue(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** Paise precision — the column is `numeric(14,2)`, so a third decimal would be silently rounded by Postgres rather than by a rule the owner can see. */
function roundToPaise(amount: number): number {
  return Math.round(amount * 100) / 100
}

function FieldError({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} role="alert" className="mt-xs text-[11px] text-destructive">
      {children}
    </p>
  )
}

/**
 * Records a payment against one credit-card statement.
 *
 * Deliberately a drawer rather than a dialog: it carries the statement's
 * payment history alongside the form, which a centred dialog has no room for,
 * and it keeps the payment list behind it visible so the owner can see which
 * row they are acting on.
 *
 * Mounted only while open (see the `{open && ...}` guard), so every open
 * seeds a fresh form from the row's current figures — no effect is needed to
 * reset stale state between two different cards.
 */
export function RecordCardPaymentDrawer({
  payment,
  open,
  onOpenChange,
}: RecordCardPaymentDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="data-[side=right]:sm:max-w-[30rem]"
        aria-label="Record a credit card payment"
      >
        {open && payment && (
          <RecordCardPaymentBody payment={payment} onClose={() => onOpenChange(false)} />
        )}
      </SheetContent>
    </Sheet>
  )
}

interface RecordCardPaymentBodyProps {
  payment: UpcomingCardPaymentWithProgress
  onClose: () => void
}

function RecordCardPaymentBody({ payment, onClose }: RecordCardPaymentBodyProps) {
  const reduceMotion = useReducedMotion()
  const identity = getInstitutionIdentity(payment.institutionName)
  const last4 = payment.maskedNumber.slice(-4)

  const historyQuery = useStatementCardPayments(payment.statementId)
  const recordPayment = useRecordCardPayment()
  const deletePayment = useDeleteCardPayment()

  // Schema depends on the row's own outstanding figure, so it is rebuilt when
  // that changes rather than validating against a stale ceiling.
  const schema = useMemo(
    () =>
      z.object({
        amount: z
          .number({ error: 'Enter the amount you paid.' })
          .positive('Enter an amount greater than zero.')
          .max(
            payment.outstanding,
            `That is more than the ${formatINR(payment.outstanding)} still outstanding on this statement.`,
          ),
        paidOn: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid date.')
          .refine(
            (value) => value <= todayDateInputValue(),
            'A payment cannot be dated in the future.',
          ),
        method: z.string(),
        note: z.string().max(500, 'Keep the note under 500 characters.'),
      }),
    [payment.outstanding],
  )

  type FormValues = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: payment.outstanding,
      paidOn: todayDateInputValue(),
      method: NO_METHOD_VALUE,
      note: '',
    },
  })

  // `useWatch` rather than `watch()`: the latter returns a function React
  // Compiler cannot memoize, which opts the whole component out of
  // compilation (the `react-hooks/incompatible-library` warning).
  const amount = useWatch({ control, name: 'amount' })
  const method = useWatch({ control, name: 'method' })
  const remainingAfter = roundToPaise(
    Math.max(0, payment.outstanding - (Number.isFinite(amount) ? amount : 0)),
  )
  const settlesInFull = Number.isFinite(amount) && amount > 0 && remainingAfter === 0

  // Nothing left to pay — the drawer still opens (the owner may want to review
  // or correct the history), but the form would validate `max(0)` against
  // every possible amount, so it is replaced by the history alone.
  const isSettled = payment.outstanding <= 0

  const onSubmit = handleSubmit(async (values) => {
    await recordPayment.mutateAsync({
      accountId: payment.tileId,
      statementId: payment.statementId,
      amount: roundToPaise(values.amount),
      paidOn: values.paidOn,
      method: values.method === NO_METHOD_VALUE ? null : values.method,
      note: values.note.trim() || null,
    })
    onClose()
  })

  return (
    <>
      <SheetHeader className="gap-sm">
        <div className="flex items-center gap-sm">
          <span
            aria-hidden="true"
            className={cn('h-9 w-1 shrink-0 rounded-full', identity.barClassName)}
          />
          <Avatar size="sm" className="shrink-0">
            <AvatarFallback className={cn('font-semibold', identity.chipClassName)}>
              {identity.initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <SheetTitle className="truncate">
              {payment.institutionName} · •••• {last4}
            </SheetTitle>
            <SheetDescription className="truncate">
              {payment.cardProduct ?? 'Product not configured'} · Due{' '}
              {formatStatementDate(payment.dueDate)}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="flex flex-col gap-md"
        >
          <dl className="grid grid-cols-3 gap-sm rounded-lg border border-border/60 bg-muted/30 p-sm">
            <div>
              <dt className="text-label-caps uppercase text-muted-foreground">Statement</dt>
              <dd className="text-body-sm font-semibold text-foreground">
                {formatINR(payment.statementTotalAmountDue)}
              </dd>
            </div>
            <div>
              <dt className="text-label-caps uppercase text-muted-foreground">Paid</dt>
              <dd className="text-body-sm font-semibold text-foreground">
                {formatINR(payment.amountPaid)}
              </dd>
            </div>
            <div>
              <dt className="text-label-caps uppercase text-muted-foreground">Outstanding</dt>
              <dd
                className={cn(
                  'text-body-sm font-semibold',
                  isSettled ? 'text-foreground/70' : 'text-foreground',
                )}
              >
                {formatINR(payment.outstanding)}
              </dd>
            </div>
          </dl>

          {isSettled ? (
            <p className="flex items-center gap-xs rounded-lg border border-border/60 p-sm text-body-sm text-muted-foreground">
              <BadgeCheck className="size-4 shrink-0" aria-hidden="true" />
              This statement is fully settled. Remove a payment below if it was recorded by mistake.
            </p>
          ) : (
            <form
              id="record-card-payment-form"
              onSubmit={onSubmit}
              className="flex flex-col gap-md"
            >
              <div>
                <div className="flex items-end justify-between gap-sm">
                  <Label htmlFor="card-payment-amount">Amount paid</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue('amount', payment.outstanding, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                  >
                    Pay full {formatINR(payment.outstanding)}
                  </Button>
                </div>
                <Input
                  id="card-payment-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  max={payment.outstanding}
                  aria-required="true"
                  aria-invalid={!!errors.amount}
                  aria-describedby={errors.amount ? 'card-payment-amount-error' : undefined}
                  className={cn(errors.amount && 'border-destructive')}
                  {...register('amount', { valueAsNumber: true })}
                />
                {errors.amount ? (
                  <FieldError id="card-payment-amount-error">
                    {errors.amount.message ?? 'Enter a valid amount.'}
                  </FieldError>
                ) : (
                  <p className="mt-xs text-[11px] text-muted-foreground">
                    {settlesInFull
                      ? 'Settles this statement in full.'
                      : `${formatINR(remainingAfter)} would remain outstanding.`}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
                <div>
                  <Label htmlFor="card-payment-date">Paid on</Label>
                  <Input
                    id="card-payment-date"
                    type="date"
                    max={todayDateInputValue()}
                    aria-invalid={!!errors.paidOn}
                    aria-describedby={errors.paidOn ? 'card-payment-date-error' : undefined}
                    className={cn(errors.paidOn && 'border-destructive')}
                    {...register('paidOn')}
                  />
                  {errors.paidOn && (
                    <FieldError id="card-payment-date-error">
                      {errors.paidOn.message ?? 'Enter a valid date.'}
                    </FieldError>
                  )}
                </div>

                <div>
                  <Label htmlFor="card-payment-method">Method</Label>
                  <Select
                    value={method}
                    onValueChange={(value) =>
                      setValue('method', (value as string) ?? NO_METHOD_VALUE, {
                        shouldDirty: true,
                      })
                    }
                  >
                    <SelectTrigger id="card-payment-method" className="w-full">
                      <SelectValue placeholder="Not specified">
                        {(current: string) =>
                          current === NO_METHOD_VALUE ? 'Not specified' : current
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_METHOD_VALUE}>Not specified</SelectItem>
                      {CARD_PAYMENT_METHODS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="card-payment-note">Note</Label>
                <Textarea
                  id="card-payment-note"
                  rows={2}
                  placeholder="Optional — reference number, who paid, anything worth remembering."
                  aria-invalid={!!errors.note}
                  aria-describedby={errors.note ? 'card-payment-note-error' : undefined}
                  {...register('note')}
                />
                {errors.note && (
                  <FieldError id="card-payment-note-error">
                    {errors.note.message ?? 'Shorten the note.'}
                  </FieldError>
                )}
              </div>

              {recordPayment.isError && (
                <p
                  role="alert"
                  className="flex items-start gap-xs rounded-lg border border-destructive/40 bg-destructive/10 p-sm text-body-sm text-destructive"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {recordPayment.error instanceof Error
                      ? recordPayment.error.message
                      : 'The payment could not be saved. Nothing was recorded — try again.'}
                  </span>
                </p>
              )}
            </form>
          )}

          <Separator />

          <section aria-labelledby="card-payment-history-heading" className="flex flex-col gap-sm">
            <h3
              id="card-payment-history-heading"
              className="flex items-center gap-xs text-label-caps uppercase text-muted-foreground"
            >
              <History className="size-3.5" aria-hidden="true" />
              Payments recorded
            </h3>

            {historyQuery.isLoading ? (
              <div className="flex flex-col gap-xs" aria-live="polite" aria-busy="true">
                <Skeleton className="h-12 w-full rounded-md" />
                <Skeleton className="h-12 w-full rounded-md" />
              </div>
            ) : historyQuery.isError ? (
              <div className="flex flex-col items-start gap-xs">
                <p role="alert" className="text-body-sm text-destructive">
                  Payment history could not be loaded. Recorded payments still count towards the
                  outstanding figure above.
                </p>
                <Button variant="outline" size="sm" onClick={() => void historyQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : (historyQuery.data?.length ?? 0) === 0 ? (
              <p className="text-body-sm text-muted-foreground">
                No payments recorded against this statement yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-xs">
                {historyQuery.data?.map((record) => (
                  <motion.li
                    key={record.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="flex items-center justify-between gap-sm rounded-md border border-border/60 px-sm py-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium text-foreground">
                        {formatINR(record.amount)}
                        <span className="font-normal text-muted-foreground">
                          {' '}
                          · {formatStatementDate(record.paidOn)}
                        </span>
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {record.method ?? 'Method not specified'}
                        {record.note ? ` · ${record.note}` : ''}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove the ${formatINR(record.amount)} payment recorded on ${formatStatementDate(record.paidOn)}`}
                      disabled={deletePayment.isPending}
                      onClick={() =>
                        deletePayment.mutate({
                          id: record.id,
                          statementId: record.statementId ?? '',
                        })
                      }
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </motion.li>
                ))}
              </ul>
            )}

            {deletePayment.isError && (
              <p role="alert" className="text-body-sm text-destructive">
                That payment could not be removed — it is still counted above.
              </p>
            )}
          </section>
        </motion.div>
      </div>

      <SheetFooter className="flex-row justify-end gap-sm">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        {!isSettled && (
          <Button
            type="submit"
            form="record-card-payment-form"
            className="btn-shimmer"
            disabled={isSubmitting || recordPayment.isPending}
          >
            {isSubmitting || recordPayment.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : settlesInFull ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Wallet className="size-4" aria-hidden="true" />
            )}
            {isSubmitting || recordPayment.isPending ? 'Recording…' : 'Record payment'}
          </Button>
        )}
      </SheetFooter>
    </>
  )
}
