import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { setFreshAccessTokenProvider } from '@/api/client'
import { BASE_PATH, appUrl } from '@/lib/basePath'
import { env, oidcEnabled } from '@/lib/env'
import { createFreshTokenProvider, followOtherTabs } from './oidcSession'

export { oidcEnabled }

let userManager: UserManager | null | undefined

/**
 * The single OIDC client of the app, or null when OIDC is not configured.
 *
 * Created on first use, which is also when the session helpers are wired:
 * requests get a token that is renewed when it has run out, and this tab
 * follows sign-ins and sign-outs made in other tabs.
 */
export function getOidcUserManager(): UserManager | null {
  if (userManager !== undefined) return userManager
  if (!oidcEnabled) {
    userManager = null
    return userManager
  }
  userManager = new UserManager({
    authority: env.oidcAuthority,
    client_id: env.oidcClientId,
    redirect_uri: appUrl('auth/callback'),
    scope: env.oidcScope,
    response_type: 'code',
    // The app reads who is signed in from /v1/me. Asking the provider as well
    // adds a second request to every renewal, and a renewal whose second
    // request fails throws away the refresh token it just received.
    loadUserInfo: false,
    // Renewal is done by oidcSession, with the refresh token, right before a
    // request needs it. The library's own timer would run in every tab at the
    // same moment, and its fallback (a hidden frame) is refused by identity
    // providers that forbid framing, Authentik among them.
    automaticSilentRenew: false,
    // localStorage, so every tab shares the session and it survives a browser
    // restart, like a cookie session would.
    userStore: new WebStorageStateStore({ store: window.localStorage }),
  })
  setFreshAccessTokenProvider(createFreshTokenProvider(userManager))
  followOtherTabs(userManager)
  return userManager
}

/** After the redirect back from the identity provider: drop `?code=…` from the address. */
export function onSigninCallback() {
  window.history.replaceState({}, document.title, BASE_PATH)
}
