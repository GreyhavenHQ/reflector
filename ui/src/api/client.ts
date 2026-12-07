import createClient, { type Middleware } from 'openapi-fetch'
import createQueryClient from 'openapi-react-query'
import type { paths } from './schema'

export const PASSWORD_TOKEN_KEY = 'reflector.password_token'

let oidcAccessTokenGetter: (() => string | null) | null = null
export function setOidcAccessTokenGetter(getter: (() => string | null) | null) {
  oidcAccessTokenGetter = getter
}

// Kept in localStorage so every tab shares the session: rooms open in a new
// tab, which would otherwise start logged out.
export function setPasswordToken(token: string | null) {
  if (token) localStorage.setItem(PASSWORD_TOKEN_KEY, token)
  else localStorage.removeItem(PASSWORD_TOKEN_KEY)
}

export function getPasswordToken() {
  return localStorage.getItem(PASSWORD_TOKEN_KEY)
}

/** The token requests are signed with, whichever login mode is active. */
export function getAccessToken(): string | null {
  return oidcAccessTokenGetter?.() ?? getPasswordToken()
}

// Set in OIDC mode. Gives a token that is still valid, renewing the session
// first when the current one has run out.
let freshAccessTokenProvider: (() => Promise<string | null>) | null = null
export function setFreshAccessTokenProvider(
  provider: (() => Promise<string | null>) | null,
) {
  freshAccessTokenProvider = provider
}

/**
 * The token for a request that is about to be sent. Prefer this over
 * `getAccessToken`, which returns whatever token is at hand, expired or not.
 */
export async function getFreshAccessToken(): Promise<string | null> {
  if (freshAccessTokenProvider) {
    try {
      const token = await freshAccessTokenProvider()
      if (token) return token
    } catch {
      // Fall back to the token at hand.
    }
  }
  return getAccessToken()
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = await getFreshAccessToken()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
}

export const apiClient = createClient<paths>({ baseUrl: '/' })
apiClient.use(authMiddleware)

export const $api = createQueryClient(apiClient)
