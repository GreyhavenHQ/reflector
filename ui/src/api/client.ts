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

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = getAccessToken()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
}

export const apiClient = createClient<paths>({ baseUrl: '/' })
apiClient.use(authMiddleware)

export const $api = createQueryClient(apiClient)
