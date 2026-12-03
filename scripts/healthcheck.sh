#!/usr/bin/env bash
URL="${1:-http://localhost:3000/health}"
LOG="$HOME/healthcheck.log"
ts=$(date '+%Y-%m-%d %H:%M:%S')
status=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$URL")

if [ "$status" = "200" ]; then
  echo "$ts OK $status $URL" >> "$LOG"
else
  echo "$ts FAIL $status $URL" >> "$LOG"
fi