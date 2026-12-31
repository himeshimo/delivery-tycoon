#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! python3 -B -c 'import sys; sys.exit(sys.version_info < (3,9))' 2>/dev/null; then
  echo 'Python 3.9 以上を用意してください。https://www.python.org/downloads/'
  exit 1
fi
printf '%s\n' 'REAL CITY 川崎 0.3.1　試遊中はこのウインドウを開いたままにしてください。終了は Control+C です。'
exec python3 -B serve.py
