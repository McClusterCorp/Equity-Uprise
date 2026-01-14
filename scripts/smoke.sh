#!/usr/bin/env bash
set -euo pipefail

API_URL=${API_URL:-http://localhost:8080}
ADMIN_EMAIL=${ADMIN_EMAIL:-admin@equityuprise.local}
ADMIN_PASSWORD=${ADMIN_PASSWORD:-Admin123!}

fail() {
  echo "smoke: $1" >&2
  exit 1
}

docker compose up -d

for _ in $(seq 1 30); do
  if curl -sSf "$API_URL/health" >/dev/null; then
    break
  fi
  sleep 2
done

curl -sSf "$API_URL/health" >/dev/null || fail "api not healthy at $API_URL"

login_json=$(curl -sSf -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

token=$(printf '%s' "$login_json" | python - <<'PY'
import json
import sys

data = json.load(sys.stdin)
token = data.get("token")
if not token:
    raise SystemExit("missing token in login response")
print(token)
PY
)

catalog_json=$(curl -sSf "$API_URL/catalog/home" -H "Authorization: Bearer $token")

printf '%s' "$catalog_json" | python - <<'PY'
import json
import sys

data = json.load(sys.stdin)
featured = data.get("featured") or []
items = []
for block in featured:
    items.extend(block.get("items") or [])
if len(items) < 1:
    raise SystemExit("no featured items returned")
PY

echo "smoke: ok"
