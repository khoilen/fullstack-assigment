#!/usr/bin/env sh
set -eu

cd "$(dirname "$0")/../.."

BASE_URL="${BASE_URL:-http://localhost:3000}"
SCHEDULE_AT="$(node -e "console.log(new Date(Date.now()+60000).toISOString())")"

curl -s "$BASE_URL/api/schedules" \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: manual-fr01' \
  -d "{
    \"type\":\"FORM_FILL\",
    \"scheduleAt\":\"$SCHEDULE_AT\",
    \"payload\":{
      \"template\":{\"message\":\"Hello {{name}}\",\"department\":\"{{department}}\"},
      \"data\":{\"name\":\"Alice\",\"department\":\"Ops\"}
    }
  }"
echo
