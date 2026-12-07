export const env = {
  oidcAuthority: import.meta.env.VITE_OIDC_AUTHORITY ?? '',
  oidcClientId: import.meta.env.VITE_OIDC_CLIENT_ID ?? '',
  // offline_access asks for a refresh token; without one the session ends
  // when the first access token expires.
  oidcScope:
    import.meta.env.VITE_OIDC_SCOPE || 'openid profile email offline_access',
} as const

export const oidcEnabled = Boolean(env.oidcAuthority && env.oidcClientId)
