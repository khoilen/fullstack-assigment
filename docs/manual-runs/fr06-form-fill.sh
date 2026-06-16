#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+2000).toISOString())")"

RESPONSE="$(curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr06' \
  -d "{
    \"type\":\"FORM_FILL\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{
      \"template\":{\"title\":\"Invoice for {{customer.name}}\",\"amount\":\"{{amount}}\",\"status\":\"{{status}}\"},
      \"data\":{\"customer\":{\"name\":\"Alice\"},\"amount\":\"100.00\",\"status\":\"ready\"}
    }
  }")"

echo "$RESPONSE"
ID="$(printf '%s' "$RESPONSE" | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>console.log(JSON.parse(s).data.id))")"
sleep 3
curl -s "$BASE_URL/api/schedules/$ID"
echo
