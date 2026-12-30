interface StatementCardCellProps {
  bankName: string | null
  cardLast4: string | null
}

/** Names whose short form isn't just the name minus its trailing "Bank". */
const SHORT_BANK_NAMES: Record<string, string> = {
  'bank of baroda': 'BoB',
  'state bank of india': 'SBI',
  'idfc first bank': 'IDFC',
  'kotak mahindra bank': 'Kotak',
}

function shortBankName(bankName: string): string {
  return SHORT_BANK_NAMES[bankName.toLowerCase()] ?? bankName.replace(/\s+bank$/i, '')
}

/**
 * Some parsed values are only partially unmasked — 212 rows hold values like
 * `XX15`, where the statement itself exposed just the final two digits.
 * Rendering those verbatim produced `RBL ····XX15`, which reads as if "XX"
 * were part of the number.
 *
 * Returns ONLY the digits actually known. Never pads, never substitutes a
 * placeholder digit: showing a card number that is partly invented would be
 * worse than showing a shorter one.
 */
function knownDigits(cardLast4: string): string | null {
  const digits = cardLast4.replace(/\D/g, '')
  return digits.length > 0 ? digits : null
}

/** Compact "which card was this on" cell, e.g. `HDFC ····1581` or `RBL ······15`. */
export function StatementCardCell({ bankName, cardLast4 }: StatementCardCellProps) {
  const bank = bankName ? shortBankName(bankName) : null
  const digits = cardLast4 ? knownDigits(cardLast4) : null
  // Keep the cell a constant width: fewer known digits means more mask dots.
  const mask = digits ? '·'.repeat(Math.max(2, 8 - digits.length)) : ''

  return (
    <span
      className="text-body-sm text-foreground"
      title={[bankName, digits && `card ending ${digits}`].filter(Boolean).join(', ')}
    >
      {bank && <span className="font-medium">{bank} </span>}
      {digits ? (
        <span className="tabular-nums text-muted-foreground">
          <span aria-hidden="true">{mask}</span>
          <span className="sr-only">card ending </span>
          {digits}
        </span>
      ) : (
        <span className="text-muted-foreground">
          <span aria-hidden="true">—</span>
          <span className="sr-only">card number not available</span>
        </span>
      )}
    </span>
  )
}
