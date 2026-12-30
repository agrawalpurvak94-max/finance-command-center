import { describe, it, expect } from 'vitest'
import { resolveLast4 } from '@/components/transactions/AccountCell'

/**
 * Which card number a user sees. Measured against the live data: 11 statement
 * rows carry no card number, 212 carry only their final two digits.
 */
describe('resolveLast4', () => {
  it('uses the line-level number when it is complete', () => {
    expect(resolveLast4('1581', '9999')).toBe('1581')
  })

  it('falls back to the account when the line has no number at all', () => {
    // The ICICI case the owner spotted: drawer showed 7010, table showed nothing.
    expect(resolveLast4(null, '7010')).toBe('7010')
  })

  it('completes a partial value when the account agrees with the known digits', () => {
    expect(resolveLast4('XX15', '3115')).toBe('3115')
    expect(resolveLast4('XX76', '3476')).toBe('3476')
    expect(resolveLast4('XX26', '2426')).toBe('2426')
  })

  it('keeps the known digits when there is no account number to fall back to', () => {
    // XX80's account genuinely has no card number stored.
    expect(resolveLast4('XX80', null)).toBe('80')
  })

  it('NEVER substitutes a number that disagrees with the digits the statement exposed', () => {
    expect(resolveLast4('XX15', '3199')).toBe('15')
  })

  it('never pads or invents digits', () => {
    expect(resolveLast4(null, null)).toBeNull()
    expect(resolveLast4('XX', null)).toBeNull()
  })
})
