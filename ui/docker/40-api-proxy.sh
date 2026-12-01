#!/bin/sh
# Runs at container start (nginx's /docker-entrypoint.d).
#
# The app calls the API at /v1 on its own hostname. When REFLECTOR_API_URL is
# set, this container forwards /v1 (HTTP and WebSocket) to that backend, so the
# UI can be deployed on its own. When it is not set, nothing is forwarded: a
# reverse proxy in front is expected to route /v1 to the backend, as the
# self-hosted stack does.
set -eu

INC=/etc/nginx/api-proxy.inc
API_URL="${REFLECTOR_API_URL:-}"
API_URL="${API_URL%/}"

if [ -z "$API_URL" ]; then
    : > "$INC"
    echo "api-proxy: REFLECTOR_API_URL is not set, /v1 is not forwarded by this container"
    exit 0
fi

case "$API_URL" in
    http://*|https://*) ;;
    *)
        echo "api-proxy: REFLECTOR_API_URL must start with http:// or https:// (got: $API_URL)" >&2
        exit 1
        ;;
esac
case "${API_URL#*://}" in
    */*)
        echo "api-proxy: REFLECTOR_API_URL must be an origin without a path, e.g. https://api.example.com (got: $API_URL)" >&2
        exit 1
        ;;
esac

# Resolve the backend through the container's own DNS on every request batch,
# so a backend that restarts with a new address is picked up without a restart.
RESOLVER=$(awk '$1 == "nameserver" { print ($2 ~ /:/ ? "[" $2 "]" : $2); exit }' /etc/resolv.conf)
if [ -z "$RESOLVER" ]; then
    echo "api-proxy: no nameserver found in /etc/resolv.conf" >&2
    exit 1
fi

cat > "$INC" <<CONF
location /v1/ {
    resolver ${RESOLVER} valid=30s;
    set \$reflector_api "${API_URL}";
    proxy_pass \$reflector_api;

    proxy_http_version 1.1;
    proxy_ssl_server_name on;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection \$connection_upgrade;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;

    # Uploads are sent in 50 MB chunks; live transcripts hold a WebSocket open.
    client_max_body_size 0;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}
CONF
echo "api-proxy: forwarding /v1 to $API_URL"
