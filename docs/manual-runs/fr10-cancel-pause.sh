#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+60000).toISOString())")"

CANCEL_RESPONSE="$(curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr10-cancel' \
  -d "{
    \"type\":\"EMAIL\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{\"recipients\":[\"ops@example.com\"],\"subject\":\"Cancel demo\",\"body\":\"Cancel this task.\"}
  }")"
echo "$CANCEL_RESPONSE"
CANCEL_ID="$(printf '%s' "$CANCEL_RESPONSE" | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>console.log(JSON.parse(s).data.id))")"
curl -s -X PATCH "$BASE_URL/api/schedules/$CANCEL_ID/cancel"
echo

PAUSE_RESPONSE="$(curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr10-pause' \
  -d "{
    \"type\":\"FILE_READ\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{\"path\":\"examples/sample.txt\"}
  }")"
echo "$PAUSE_RESPONSE"
PAUSE_ID="$(printf '%s' "$PAUSE_RESPONSE" | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>console.log(JSON.parse(s).data.id))")"
curl -s -X PATCH "$BASE_URL/api/schedules/$PAUSE_ID/pause"
echo
curl -s -X PATCH "$BASE_URL/api/schedules/$PAUSE_ID/resume"
echo
