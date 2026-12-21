# Reflector UI (v2)

Vite + React 19 + TypeScript SPA. Lives alongside the existing Next.js app in `../www` while the migration is in progress: under `/v2` on the same hostname in the self-hosted stack, or at the root of its own hostname (see [Deployment](#deployment)).

## Stack

- **Vite** + **React 19** + **TypeScript**
- **Tailwind v4** with Greyhaven design tokens (`src/styles/greyhaven.css`)
- **React Router v7**, routes mounted under the base path the container is started with (`src/lib/basePath.ts`)
- **TanStack Query** + **openapi-fetch** with types generated from the backend OpenAPI spec
- **nuqs** for URL-backed page/search state on `/browse`
- **react-oidc-context** (OIDC Authorization Code + PKCE) for the JWT auth backend
- Password-form fallback for the `password` auth backend (`POST /v1/auth/login`)

## Local development

```bash
cd ui
pnpm install

# Point the dev server at your local backend (defaults to http://localhost:1250).
cp .env.example .env
# Edit VITE_OIDC_AUTHORITY / VITE_OIDC_CLIENT_ID if your backend runs in JWT mode.

pnpm dev          # http://localhost:3001/v2/ (VITE_BASE_PATH changes the path)
pnpm build        # production bundle in dist/
pnpm typecheck    # tsc --noEmit
pnpm openapi      # regenerate src/api/schema.d.ts from the running backend
```

`pnpm openapi` hits `http://127.0.0.1:1250/openapi.json` — start the backend first (`cd ../server && uv run -m reflector.app --reload`).

## Auth modes

The SPA auto-detects the backend's auth backend:

- **JWT (OIDC/SSO via Authentik):** set `VITE_OIDC_AUTHORITY` and `VITE_OIDC_CLIENT_ID`. The app does the Authorization Code + PKCE flow; Authentik hosts the login page. Register a **Public** OAuth client with the redirect URI `<app address>/auth/callback`, where the app address includes the base path (for example `https://app.example.com/v2`, or just `https://ui.example.com` on its own hostname). Enable the `offline_access` scope on the provider: the app keeps the session alive with a refresh token, renewed right before a request needs it, and shares the session between tabs. Without that scope the session ends when the first access token expires. How long a session lasts is set on the provider, not in the app: with a refresh token it lasts as long as the provider's *Refresh Token validity*, counted again from every renewal, so it only ends after that long without using the app. Logging out ends the Reflector session only and returns to the app's signed-out page; the identity provider's own session is kept, so signing in again may not ask for a password. No client secret is baked into the bundle.
- **Password:** leave the OIDC env vars blank. The app shows an in-page email/password form that posts to `/v1/auth/login` and stores the returned JWT in `sessionStorage`.
- **None:** when the backend runs with `AUTH_BACKEND=none`, `GET /v1/config` reports it and the SPA opens every page without a login. Requests are anonymous, so features that need a user (API keys, room ownership) are not meaningful in this mode.

## Deployment

The image is the same everywhere; two variables read when the container starts say where it lives. Neither needs a rebuild.

| Variable | Meaning |
|---|---|
| `UI_BASE_PATH` | Path the app is served under. `/` (default) when it has a hostname to itself; `/v2/` when it shares one with the old frontend. Links the app builds (rooms, shared transcripts, login redirects) follow it. |
| `REFLECTOR_API_URL` | Backend origin, e.g. `https://api.example.com`. The container forwards `/v1` there. Leave unset when a proxy in front already routes `/v1` to the backend. |

**Self-hosted stack.** `docker-compose.selfhosted.yml` defines a `ui` service with `UI_BASE_PATH=/v2/`. Caddy routes `/v2/*` to `ui:80`, `/v1/*` to the backend, and leaves the root path on the existing `web` service.

**On its own hostname.** `docker-compose.ui.yml` runs only this app, at `/`, with `REFLECTOR_API_URL` pointing at an existing backend. Room links are then `https://<ui host>/<room>`. For calendar sync to recognise those links, add the address to `UI_EXTRA_BASE_URLS` on the backend.

Pass OIDC config as build args (Vite inlines `VITE_*` at build time):

```bash
VITE_OIDC_AUTHORITY=https://auth.example/application/o/reflector/ \
VITE_OIDC_CLIENT_ID=reflector-ui \
docker compose -f docker-compose.selfhosted.yml build ui
docker compose -f docker-compose.selfhosted.yml up -d ui
```

## Pages

- `/browse` — transcript list with FTS search, source/room/trash filters, pagination (`/` redirects here)
- `/transcripts/:id` — transcript detail and playback; `/transcripts/:id/upload` and `/transcripts/:id/record` create content
- `/shared/:id` — public share view (no login)
- `/rooms` — rooms list, create, edit, delete
- `/:roomName` and `/:roomName/:meetingId` — join a meeting (Daily, LiveKit, Whereby), open to guests
- `/settings/api-keys` — API keys
- `/welcome` — logged-out landing (OIDC mode)
- `/login` — password login form (password mode)
- `/auth/callback` — OIDC redirect target

What is still missing compared to `www` is tracked in [`vibedocs/TODO/uiv2-gap-closure.md`](../vibedocs/TODO/uiv2-gap-closure.md).

## Directory map

```
src/
  api/         fetch client, generated OpenAPI types
  auth/        AuthProvider, RequireAuth, OIDC config
  components/
    browse/    TranscriptRow, FilterBar, Pagination
    home/      LanguagePair, RoomPicker
    icons.tsx  lucide-react wrapper (compat with prototype I.* shape)
    layout/    AppShell, AppSidebar, TopBar
    rooms/     RoomsTable, RoomFormDialog, DeleteRoomDialog
    ui/        primitives (Button, StatusDot, StatusBadge, SidebarItem, …)
  hooks/       useRooms, useTranscripts
  lib/         utils, format helpers, types
  pages/       HomePage, BrowsePage, RoomsPage, LoggedOut, LoginForm, AuthCallback
  styles/      greyhaven.css, reflector-forms.css, index.css (Tailwind entry)
```
