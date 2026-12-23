import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  AuthProvider as OidcAuthProvider,
  useAuth as useOidcAuth,
} from 'react-oidc-context'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  getPasswordToken,
  PASSWORD_TOKEN_KEY,
  setPasswordToken,
  setOidcAccessTokenGetter,
} from '@/api/client'
import { AuthContext, type AuthContextValue, type AuthUser } from './AuthContext'
import { useServerConfig } from '@/hooks/useServerConfig'
import { getOidcUserManager, onSigninCallback } from './oidcConfig'
import { isRenewalStalled, SessionUnverifiedError } from './oidcSession'

// How often to ask again while the sign-in service cannot be reached.
const UNVERIFIED_RETRY_MS = 15_000

// `identityKey` names who is signed in. It must stay the same when only the
// access token is renewed: a new key drops the cached user, which reports
// "loading" and makes RequireAuth unmount the page mid-session.
function useMeQuery(identityKey: string | null | undefined) {
  return useQuery<AuthUser>({
    queryKey: ['auth', 'me', identityKey ?? 'anon'],
    enabled: !!identityKey,
    queryFn: async () => {
      const { data, error, response } = await apiClient.GET('/v1/me')
      if (error || !response.ok) {
        if (response.status === 401) {
          // The token ran out and the identity provider could not be reached
          // to renew it. The session is not over, so this is not "signed out".
          if (isRenewalStalled()) throw new SessionUnverifiedError()
          return null
        }
        throw Object.assign(new Error('me request failed'), { status: response.status })
      }
      return (data ?? null) as AuthUser
    },
    staleTime: 60_000,
    refetchInterval: (query) =>
      query.state.error instanceof SessionUnverifiedError ? UNVERIFIED_RETRY_MS : false,
  })
}

function PasswordAuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => getPasswordToken())
  const meQuery = useMeQuery(token)

  // Follow logins and logouts made in other tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PASSWORD_TOKEN_KEY) setToken(e.newValue)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const loginWithPassword = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const detail = await res
          .json()
          .then((j: { detail?: string }) => j?.detail)
          .catch(() => null)
        throw new Error(detail ?? 'Invalid credentials')
      }
      const json = (await res.json()) as { access_token: string }
      setPasswordToken(json.access_token)
      setToken(json.access_token)
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    setPasswordToken(null)
    setToken(null)
    await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
  }, [queryClient])

  const loginWithOidc = useCallback(() => {
    console.warn('OIDC login not configured; use loginWithPassword')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      mode: 'password',
      loading: meQuery.isLoading,
      authenticated: !!token && meQuery.data != null,
      user: meQuery.data ?? null,
      error: (meQuery.error as Error | null) ?? null,
      loginWithOidc,
      loginWithPassword,
      logout,
    }),
    [token, meQuery.isLoading, meQuery.data, meQuery.error, loginWithOidc, loginWithPassword, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function OidcAuthBridge({ children }: { children: ReactNode }) {
  const oidc = useOidcAuth()
  const queryClient = useQueryClient()
  const accessToken = oidc.user?.access_token ?? null

  useEffect(() => {
    setOidcAccessTokenGetter(() => accessToken)
    return () => setOidcAccessTokenGetter(null)
  }, [accessToken])

  const meQuery = useMeQuery(accessToken ? (oidc.user?.profile.sub ?? accessToken) : null)

  // The user is cached per person, not per token. If the server refused an
  // earlier token ("no user"), ask again once a new one arrives.
  const refetchMe = meQuery.refetch
  const rejected = meQuery.data === null
  useEffect(() => {
    if (accessToken && rejected) void refetchMe()
    // Only a new token is a reason to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  const loginWithOidc = useCallback(() => oidc.signinRedirect(), [oidc])
  const loginWithPassword = useCallback(async () => {
    throw new Error('Password login is disabled in OIDC mode')
  }, [])
  // Signs out of Reflector and stays in Reflector, which then shows its own
  // signed-out page. Going through the identity provider's logout instead
  // leaves the user on the provider's page. The provider's own session is
  // kept, as it may serve other apps.
  const logout = useCallback(async () => {
    // Make the tokens useless before forgetting them. Not every provider
    // allows it, and the sign-out must not depend on it.
    await oidc.revokeTokens().catch(() => undefined)
    await oidc.removeUser()
    await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] })
  }, [oidc, queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({
      mode: 'oidc',
      loading: oidc.isLoading || meQuery.isLoading,
      authenticated: !!accessToken && meQuery.data != null,
      user: meQuery.data ?? null,
      error: (oidc.error ?? (meQuery.error as Error | null)) ?? null,
      loginWithOidc,
      loginWithPassword,
      logout,
    }),
    [oidc.isLoading, oidc.error, accessToken, meQuery.isLoading, meQuery.data, meQuery.error, loginWithOidc, loginWithPassword, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function NoAuthProvider({ children }: { children: ReactNode }) {
  const value = useMemo<AuthContextValue>(
    () => ({
      mode: 'none',
      loading: false,
      // Nothing to sign in to: every page is open and requests are anonymous.
      authenticated: true,
      user: null,
      error: null,
      loginWithOidc: () => undefined,
      loginWithPassword: async () => {
        throw new Error('Login is disabled on this server')
      },
      logout: async () => undefined,
    }),
    [],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // The server decides whether there is any login at all, so wait for its
  // answer before mounting pages that would otherwise redirect to sign-in.
  // If it cannot be reached, fall back to the build-time auth mode.
  const serverConfig = useServerConfig()
  if (serverConfig.isPending) {
    return (
      <div className="h-screen grid place-items-center text-fg-muted font-sans">
        Loading…
      </div>
    )
  }
  if (serverConfig.data?.auth_backend === 'none') {
    return <NoAuthProvider>{children}</NoAuthProvider>
  }

  const userManager = getOidcUserManager()
  if (!userManager) {
    return <PasswordAuthProvider>{children}</PasswordAuthProvider>
  }
  return (
    <OidcAuthProvider userManager={userManager} onSigninCallback={onSigninCallback}>
      <OidcAuthBridge>{children}</OidcAuthBridge>
    </OidcAuthProvider>
  )
}
