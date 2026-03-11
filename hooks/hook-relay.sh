#!/bin/bash
EVENT_TYPE="$1"
INPUT=$(cat)
curl -sf -X POST "http://127.0.0.1:12345/hooks/${EVENT_TYPE}" \
  -H "Content-Type: application/json" \
  -d "$INPUT" \
  > /dev/null 2>&1 &
exit 0
