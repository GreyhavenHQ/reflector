import { ErrorResponse, type User, type UserManager } from 'oidc-client-ts'

// Renew this long before the token runs out, so a request never leaves with a
// token that expires on the way.
const RENEW_MARGIN_SECONDS = 60
const RENEW_LOCK = 'reflector-oidc-renew'
const USER_KEY_PREFIX = 'oidc.user:'
// Pauses before trying a failed renewal again. They are short on purpose: the
// identity provider may have replaced the refresh token already, with the
// answer lost on the way, and it accepts the old one again only briefly.
const RENEW_RETRY_DELAYS_MS = [1000, 3000]
const RENEW_TIMEOUT_SECONDS = 10
// Answers that say the provider is having trouble, not that the session is over.
const PROVIDER_TROUBLE = new Set(['server_error', 'temporarily_unavailable'])

// Kept to find out afterwards what went wrong with a session: why the last
// one ended, and the latest renewals that failed. No token is written here.
export const LAST_SESSION_END_KEY = 'reflector.auth.last_session_end'
export const RENEW_FAILURES_KEY = 'reflector.auth.renew_failures'
const RENEW_FAILURES_KEPT = 30
const PROBE_TIMEOUT_MS = 8000

// True while the last renewal failed for a reason that may pass, such as the
// identity provider being unreachable. The session still exists; it just
// cannot be used until a renewal gets through.
let renewalStalled = false

export function isRenewalStalled(): boolean {
  return renewalStalled
}

/**
 * The server refused a request, but only because the token ran out and could
 * not be renewed for now. Not the same as being signed out.
 */
export class SessionUnverifiedError extends Error {
  constructor() {
    super('The sign-in service cannot be reached')
    this.name = 'SessionUnverifiedError'
  }
}

function note(key: string, reason: string) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ at: new Date().toISOString(), reason }))
  } catch {
    // Storage full or blocked. The note is only a debugging aid.
  }
}

function describe(error: unknown): string {
  if (error instanceof ErrorResponse) {
    return [error.error, error.error_description].filter(Boolean).join(': ')
  }
  return error instanceof Error ? error.message : String(error)
}

/** Whether a plain request to `url` gets an answer, whatever the answer is. */
async function answers(url: string): Promise<string> {
  const started = performance.now()
  try {
    // no-cors: another site's answer cannot be read, but the request only
    // succeeds when the server was reached, which is the question here.
    const response = await fetch(url, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    })
    const answer = response.type === 'opaque' ? 'reached' : String(response.status)
    return `${answer} in ${Math.round(performance.now() - started)}ms`
  } catch (error) {
    return `failed: ${describe(error)}`
  }
}

/**
 * Notes a renewal that failed without an answer from the identity provider,
 * together with what could be reached at that moment: this app's own server,
 * and the provider with a different request. Tells a browser without network
 * from a provider that is down from a refusal of the renewal request alone.
 */
async function recordRenewFailure(userManager: UserManager, reason: string) {
  const entry = {
    at: new Date().toISOString(),
    reason,
    online: navigator.onLine,
    visible: document.visibilityState,
  }
  const [app, provider] = await Promise.all([
    answers('/v1/config'),
    answers(userManager.settings.metadataUrl),
  ])
  try {
    const kept = JSON.parse(
      window.localStorage.getItem(RENEW_FAILURES_KEY) ?? '[]',
    ) as unknown[]
    kept.push({ ...entry, app, provider })
    window.localStorage.setItem(
      RENEW_FAILURES_KEY,
      JSON.stringify(kept.slice(-RENEW_FAILURES_KEPT)),
    )
  } catch {
    // Storage full or blocked. The note is only a debugging aid.
  }
}

/** Whether the identity provider said the session cannot be renewed any more. */
function sessionRefused(error: unknown): boolean {
  return error instanceof ErrorResponse && !PROVIDER_TROUBLE.has(error.error ?? '')
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Renews the session, trying again when the attempt failed for a reason that
 * may pass: no network, a timeout, the provider being down.
 */
async function signinSilentWithRetry(userManager: UserManager): Promise<User | null> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await userManager.signinSilent({
        silentRequestTimeoutInSeconds: RENEW_TIMEOUT_SECONDS,
      })
    } catch (error) {
      if (sessionRefused(error) || attempt >= RENEW_RETRY_DELAYS_MS.length) throw error
      await sleep(RENEW_RETRY_DELAYS_MS[attempt])
    }
  }
}

function secondsLeft(user: User): number {
  return user.expires_at === undefined
    ? Number.POSITIVE_INFINITY
    : user.expires_at - Date.now() / 1000
}

/**
 * One renewal at a time across all tabs. The identity provider replaces the
 * refresh token every time it is used, so two tabs renewing at once would
 * cancel each other's session.
 */
function withRenewLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(RENEW_LOCK, task)
  }
  return task()
}

/**
 * Returns a function that gives a token good for a request sent right now.
 *
 * The access token is short-lived. When it has (nearly) run out and there is
 * a refresh token, the session is renewed first; the caller just waits a
 * moment longer. Without this, coming back to a tab after the token expired
 * sent the next request with a dead token, the server answered 401, and the
 * app showed the signed-out page even though the session could be renewed.
 */
export function createFreshTokenProvider(
  userManager: UserManager,
): () => Promise<string | null> {
  let inFlight: Promise<string | null> | null = null

  const renew = async (stale: User): Promise<string | null> => {
    try {
      const user = await withRenewLock(async () => {
        // Another tab may have renewed while this one waited for the lock.
        // Reading with `true` also updates this tab's signed-in state.
        const latest = await userManager.getUser(true)
        if (!latest) return null
        if (secondsLeft(latest) > RENEW_MARGIN_SECONDS) return latest
        return signinSilentWithRetry(userManager)
      })
      renewalStalled = false
      return user?.access_token ?? null
    } catch (error) {
      if (sessionRefused(error)) {
        renewalStalled = false
        // The identity provider refused the refresh token: the session is
        // over. Forget it so the app shows the sign-in page.
        note(LAST_SESSION_END_KEY, `renewal refused: ${describe(error)}`)
        await userManager.removeUser()
        return null
      }
      // Offline, timeout: may pass. Keep the session and let the request try.
      renewalStalled = true
      void recordRenewFailure(userManager, describe(error))
      console.warn('Session renewal failed, the session is kept', error)
      return stale.access_token
    }
  }

  return async () => {
    const user = await userManager.getUser()
    if (!user) return null
    if (secondsLeft(user) > RENEW_MARGIN_SECONDS || !user.refresh_token) {
      // Valid again, for instance renewed by another tab.
      renewalStalled = false
      return user.access_token
    }
    inFlight ??= renew(user).finally(() => {
      inFlight = null
    })
    return inFlight
  }
}

/** Follow sign-ins, renewals and sign-outs that happen in other tabs. */
export function followOtherTabs(userManager: UserManager): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea !== window.localStorage) return
    // key is null when the whole storage was cleared.
    if (event.key !== null && !event.key.startsWith(USER_KEY_PREFIX)) return
    if (event.key === null || event.newValue === null) {
      void userManager.removeUser()
    } else {
      void userManager.getUser(true)
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
