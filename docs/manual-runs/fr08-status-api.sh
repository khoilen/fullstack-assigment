#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+60000).toISOString())")"

RESPONSE="$(curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr08' \
  -d "{
    \"type\":\"FORM_FILL\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{\"template\":{\"message\":\"Status API {{value}}\"},\"data\":{\"value\":\"demo\"}}
  }")"

echo "$RESPONSE"
ID="$(printf '%s' "$RESPONSE" | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>console.log(JSON.parse(s).data.id))")"

curl -s "$BASE_URL/api/schedules"
echo

curl -s "$BASE_URL/api/schedules/$ID"
echo
