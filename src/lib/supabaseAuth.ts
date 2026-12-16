/**
 * Owner identity for a single-tenant deployment.
 *
 * This application is not a SaaS platform — there is exactly one financial
 * ecosystem behind it, and every row in every table carries the same
 * `user_id`. It therefore runs without a sign-in screen.
 *
 * This module previously established that identity by signing in with an
 * email and password read from `VITE_*` variables. Vite inlines those as
 * string literals, so both ended up in the published JavaScript bundle and
 * were readable by anyone who opened the site. The password has been removed
 * for that reason; it must also be rotated in Supabase, because the value
 * that shipped is permanently compromised.
 *
 * What replaces it is `VITE_FCC_OWNER_ID`: the owner's UUID. It is also
 * inlined into the bundle, but a UUID is an identifier rather than a
 * credential — on its own it authenticates nothing and opens nothing. Access
 * is governed entirely by the database's own policies.
 */

/**
 * Owner UUID stamped on rows this client creates.
 *
 * Defaulted rather than required. This deployment has exactly one owner, and
 * every existing row already carries this id, so a build that forgets to set
 * the variable should still work rather than fail every write at runtime.
 *
 * Safe to hold in source: a UUID is an identifier, not a credential. It is
 * already present in the published bundle and in every API response, and it
 * grants nothing on its own — access is decided entirely by database policy.
 * `VITE_FCC_OWNER_ID` still overrides it when a different owner is needed.
 */
const DEFAULT_OWNER_ID = '2f324f4d-1dc3-4ec5-8c23-93da480842c7'

const OWNER_ID = import.meta.env.VITE_FCC_OWNER_ID || DEFAULT_OWNER_ID

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Retained so `main.tsx` and any future caller keep a stable contract.
 *
 * There is no session to establish: the app talks to Supabase with the
 * publishable anon key and relies on database policy for access control.
 * Resolving immediately keeps startup free of a network round-trip that
 * previously blocked first paint.
 */
export function ensureSupabaseSession(): Promise<void> {
  return Promise.resolve()
}

/**
 * Resolves the owner UUID to stamp on created rows.
 *
 * Deliberately still `async`: every call site awaits it, and keeping the
 * signature means no repository has to change.
 *
 * Throws only on the write path, and only when the variable is missing or
 * malformed — reads never call this, so a misconfigured environment degrades
 * to "cannot save" with an actionable message rather than a blank app.
 */
export async function getCurrentUserId(): Promise<string> {
  if (!OWNER_ID || !UUID_RE.test(OWNER_ID)) {
    throw new Error(
      `Owner id "${OWNER_ID}" is not a valid UUID — cannot resolve the owner ` +
        'for this operation. Check VITE_FCC_OWNER_ID in the deployment ' +
        'environment, or leave it unset to use the built-in default.',
    )
  }
  return OWNER_ID
}
