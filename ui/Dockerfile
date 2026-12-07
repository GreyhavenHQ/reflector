# syntax=docker/dockerfile:1

FROM node:22-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .

# Vite bakes VITE_* env vars into the bundle at build time.
ARG VITE_OIDC_AUTHORITY=
ARG VITE_OIDC_CLIENT_ID=
ARG VITE_OIDC_SCOPE="openid profile email offline_access"
ENV VITE_OIDC_AUTHORITY=$VITE_OIDC_AUTHORITY \
    VITE_OIDC_CLIENT_ID=$VITE_OIDC_CLIENT_ID \
    VITE_OIDC_SCOPE=$VITE_OIDC_SCOPE

# The path the app is served under is only known when the container starts
# (UI_BASE_PATH), so the build uses a placeholder that docker/35-base-path.sh
# replaces. Keep the two in sync.
ENV VITE_BASE_PATH=/__REFLECTOR_UI_BASE_PATH__/

RUN pnpm build

FROM nginx:alpine
COPY --from=builder /app/dist /opt/reflector-ui
COPY nginx.conf /etc/nginx/conf.d/default.conf
# At start: put the app at UI_BASE_PATH, and forward /v1 to REFLECTOR_API_URL
# when that is set.
COPY docker/35-base-path.sh docker/40-api-proxy.sh /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/35-base-path.sh /docker-entrypoint.d/40-api-proxy.sh \
    && touch /etc/nginx/api-proxy.inc /etc/nginx/app-locations.inc
# "/" when the app has a hostname to itself, "/v2/" next to the old frontend.
ENV UI_BASE_PATH=/
EXPOSE 80
