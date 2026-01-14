#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

API_URL="${API_URL:-http://localhost:8080}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@equityuprise.local}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-Admin123!}"

echo "[smoke] bringing up docker services..."
docker compose up -d >/dev/null

echo "[smoke] waiting for API at $API_URL ..."
ok=0
for i in $(seq 1 60); do
  if curl -sS --max-time 2 "$API_URL/" >/dev/null 2>&1; then
    ok=1
    break
  fi
  sleep 1
done
if [ "$ok" -ne 1 ]; then
  echo "[smoke] FAIL: API not reachable at $API_URL after 60s" >&2
  exit 1
fi

echo "[smoke] logging in as seeded admin..."
LOGIN_RAW="$(curl -sS -w "\n%{http_code}" -X POST "$API_URL/auth/login" \
  -H "content-type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")"

TOKEN="$(printf '%s' "$LOGIN_RAW" | node -e '
let d=""; process.stdin.on("data",c=>d+=c);
process.stdin.on("end",()=>{ try {
  const idx = d.lastIndexOf("\n");
  const body = idx >= 0 ? d.slice(0, idx) : d;
  const status = idx >= 0 ? d.slice(idx + 1).trim() : "";
  const j = JSON.parse(body || "{}");
  if (status && status !== "200") {
    const err = j && j.error ? j.error : ("http_" + status);
    console.error("[smoke] FAIL: login failed (" + err + ")");
    process.exit(2);
  }
  if (j && j.error) {
    console.error("[smoke] FAIL: login failed (" + j.error + ")");
    process.exit(2);
  }
  if(!j.token){ console.error("[smoke] FAIL: login response missing token"); process.exit(2); }
  process.stdout.write(j.token);
} catch(e){ console.error("[smoke] FAIL: login response not valid JSON"); process.exit(3); }});
')"

echo "[smoke] fetching /catalog/home..."
HOME_RAW="$(curl -sS -w "\n%{http_code}" "$API_URL/catalog/home" -H "authorization: Bearer $TOKEN")"

printf '%s' "$HOME_RAW" | node -e '
let d=""; process.stdin.on("data",c=>d+=c);
process.stdin.on("end",()=>{ try {
  const idx = d.lastIndexOf("\n");
  const body = idx >= 0 ? d.slice(0, idx) : d;
  const status = idx >= 0 ? d.slice(idx + 1).trim() : "";
  if (status && status !== "200") {
    console.error("[smoke] FAIL: /catalog/home HTTP " + status);
    process.exit(1);
  }
  const j=JSON.parse(body || "{}");
  const featured = Array.isArray(j.featured) ? j.featured : [];
  const items = featured[0] && Array.isArray(featured[0].items) ? featured[0].items : [];
  if(items.length < 1){
    console.error("[smoke] FAIL: featured items empty or missing");
    process.exit(1);
  }
  console.log("[smoke] OK: featured items =", items.length);
} catch(e){
  console.error("[smoke] FAIL: /catalog/home not valid JSON");
  process.exit(1);
}});
'

echo "[smoke] PASS"
