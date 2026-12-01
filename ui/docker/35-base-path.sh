#!/bin/sh
# Runs at container start (nginx's /docker-entrypoint.d).
#
# The image is built once, with a placeholder where the app's base path goes.
# This script puts the real path in, from UI_BASE_PATH:
#   /      the app has a hostname to itself (default)
#   /v2/   the app shares a hostname with the old frontend, as in the
#          self-hosted stack, where a proxy in front routes /v2 here
set -eu

PLACEHOLDER=/__REFLECTOR_UI_BASE_PATH__/
SRC=/opt/reflector-ui
ROOT=/usr/share/nginx/html
INC=/etc/nginx/app-locations.inc

fail() {
    echo "base-path: $1" >&2
    exit 1
}

# Accept "/", "v2", "/v2" and "/v2/" alike.
BASE="${UI_BASE_PATH:-/}"
BASE="/${BASE#/}"
BASE="${BASE%/}/"

case "$BASE" in
    *[!A-Za-z0-9._~/-]* | *//* | */../* | */./*)
        fail "UI_BASE_PATH must be a plain path such as / or /v2/ (got: ${UI_BASE_PATH:-})"
        ;;
    /v1/*)
        fail "UI_BASE_PATH cannot be under /v1, that is where the API is (got: ${UI_BASE_PATH:-})"
        ;;
esac

# Start from the untouched build every time, so a restart gives the same result.
find "$ROOT" -mindepth 1 -delete
mkdir -p "$ROOT$BASE"
cp -R "$SRC"/. "$ROOT$BASE"

grep -rlF "$PLACEHOLDER" "$ROOT$BASE" | while IFS= read -r file; do
    sed -i "s|$PLACEHOLDER|$BASE|g" "$file"
done

# A placeholder in any other shape (say, without its trailing slash) would be
# a link that silently goes nowhere. Refuse to serve that.
if grep -rqF "__REFLECTOR_UI_BASE_PATH__" "$ROOT$BASE"; then
    fail "the build still contains the base path placeholder in: $(grep -rlF "__REFLECTOR_UI_BASE_PATH__" "$ROOT$BASE" | tr '\n' ' ')"
fi

if [ "$BASE" = "/" ]; then
    cat > "$INC" <<'CONF'
# The app owns the hostname. Unknown paths are client-side routes.
location / {
    try_files $uri /index.html;
}
CONF
else
    cat > "$INC" <<CONF
# The app lives under ${BASE}. Unknown paths below it are client-side routes.
location ${BASE} {
    try_files \$uri ${BASE}index.html;
}
# Without the trailing slash, redirect so relative paths resolve.
location = ${BASE%/} {
    return 301 ${BASE};
}
# Convenience for reaching the container directly.
location = / {
    return 302 ${BASE};
}
CONF
fi

cat >> "$INC" <<CONF
# Files with a content hash in their name never change.
location ${BASE}assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
CONF

echo "base-path: serving the app at $BASE"
