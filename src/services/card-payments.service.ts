import type { CardPaymentRepository } from '@/repositories/card-payment.repository'
import { SupabaseCardPaymentRepository } from '@/repositories/supabase-card-payment.repository'
import { supabase } from '@/lib/supabase'

/**
 * Single swap point for manually recorded credit-card payments, same shape as
 * every other `*.service.ts` in this project: hooks import the repository from
 * here and never construct one, so replacing the implementation touches this
 * line only.
 */
export const cardPaymentRepository: CardPaymentRepository = new SupabaseCardPaymentRepository(
  supabase,
)
