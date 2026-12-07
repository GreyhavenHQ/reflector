import { ErrorResponse, type User, type UserManager } from 'oidc-client-ts'

// Renew this long before the token runs out, so a request never leaves with a
// token that expires on the way.
const RENEW_MARGIN_SECONDS = 60
const RENEW_LOCK = 'reflector-oidc-renew'
const USER_KEY_PREFIX = 'oidc.user:'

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
        return userManager.signinSilent()
      })
      return user?.access_token ?? null
    } catch (error) {
      if (error instanceof ErrorResponse) {
        // The identity provider refused the refresh token: the session is
        // over. Forget it so the app shows the sign-in page.
        await userManager.removeUser()
        return null
      }
      // Offline, timeout: may pass. Keep the session and let the request try.
      return stale.access_token
    }
  }

  return async () => {
    const user = await userManager.getUser()
    if (!user) return null
    if (secondsLeft(user) > RENEW_MARGIN_SECONDS || !user.refresh_token) {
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
