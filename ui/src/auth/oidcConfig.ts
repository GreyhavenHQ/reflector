import type { AuthProviderProps } from 'react-oidc-context'
import { WebStorageStateStore } from 'oidc-client-ts'
import { BASE_PATH, appUrl } from '@/lib/basePath'
import { env, oidcEnabled } from '@/lib/env'

export { oidcEnabled }

export function buildOidcConfig(): AuthProviderProps | null {
  if (!oidcEnabled) return null
  const redirectUri = appUrl('auth/callback')
  const silentRedirectUri = appUrl('auth/silent-renew')
  const postLogoutRedirectUri = appUrl()
  return {
    authority: env.oidcAuthority,
    client_id: env.oidcClientId,
    redirect_uri: redirectUri,
    silent_redirect_uri: silentRedirectUri,
    post_logout_redirect_uri: postLogoutRedirectUri,
    scope: env.oidcScope,
    response_type: 'code',
    loadUserInfo: true,
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    onSigninCallback: () => {
      window.history.replaceState({}, document.title, BASE_PATH)
    },
  }
}
