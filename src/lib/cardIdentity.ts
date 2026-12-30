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
