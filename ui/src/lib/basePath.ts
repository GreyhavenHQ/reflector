/**
 * Where the app is served from.
 *
 * The path is not known when the bundle is built: the same image runs at the
 * root of its own domain ("/") and under "/v2/" next to the old frontend. The
 * container writes the real value into index.html at start (see
 * docker/35-base-path.sh), so it is read from the page, not from a constant
 * the bundler could inline.
 */
function readBasePath(): string {
  const declared = document
    .querySelector('meta[name="reflector-base-path"]')
    ?.getAttribute('content')
  const raw = declared || import.meta.env.BASE_URL
  const trimmed = raw.replace(/^\/+|\/+$/g, '')
  return trimmed ? `/${trimmed}/` : '/'
}

/** Base path with a leading and trailing slash: "/" or "/v2/". */
export const BASE_PATH = readBasePath()

/** The same path as React Router wants it: "/" or "/v2". */
export const ROUTER_BASENAME = BASE_PATH === '/' ? '/' : BASE_PATH.slice(0, -1)

/** Absolute URL of a page or public file of this app, e.g. `appUrl('shared/abc')`. */
export function appUrl(path = ''): string {
  return `${window.location.origin}${BASE_PATH}${path.replace(/^\/+/, '')}`
}
