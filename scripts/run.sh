#!/usr/bin/env bash
# Builds the bot if something changed, and runs it.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ "${1:-}" == -h || "${1:-}" == --help ]]; then
  cat <<'HELP'
usage: scripts/run.sh             run the bot until Ctrl+C
       scripts/run.sh try /ping   use a command without Discord; `try` alone lists them
       scripts/run.sh check       test the login, and change nothing
       scripts/run.sh invite      print an offline invite link with the configured server preselected
       scripts/run.sh voice DIR   transcribe every *.ogg in a folder, without Discord
HELP
  exit 0
fi
export PATH="$HOME/.blood/bin:$PATH" BLOOD_CC="${BLOOD_CC:-$PWD/scripts/cc}"
command -v blood >/dev/null || { echo 'Blood 0.0.25 is missing. See README.md, "Quick start".' >&2; exit 1; }
umask 077
mkdir -p build
log=$(mktemp)
trap 'rm -f "$log"' EXIT
if ! blood build bot.main -o build/bot >"$log" 2>&1; then
  cat "$log" >&2
  exit 1
fi
rm -f "$log"
exec build/bot "$@"
