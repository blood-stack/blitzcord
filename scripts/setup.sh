#!/usr/bin/env bash
# Asks for the settings and writes config.json, readable by you only. Never shows the token.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ "${1:-}" == -h || "${1:-}" == --help ]]; then
  echo 'usage: scripts/setup.sh   (asks for each setting; Enter keeps the saved one, - clears an optional one)'
  exit 0
fi
command -v jq >/dev/null || { echo 'jq is missing. Install it, then run this again.' >&2; exit 1; }
umask 077
config=config.json
[[ -s $config ]] || echo '{}' >"$config"
jq -e 'type == "object"' "$config" >/dev/null 2>&1 || { echo "$config is damaged. Repair it or move it away, then run this again." >&2; exit 1; }
saved() { jq -r --arg key "$1" '.[$key] // ""' "$config"; }

echo 'Token: https://discord.com/developers/applications > your app > Bot > Reset Token'
read -rsp "Bot token (hidden)$([[ -z $(saved token) ]] || echo ' [Enter keeps the saved one]'): " token
echo
[[ -n $token ]] || token=$(saved token)
[[ $token =~ ^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$ ]] || { echo "That isn't a bot token. Nothing was changed." >&2; exit 1; }

ask() { # ask KEY QUESTION
  local answer old
  old=$(saved "$1")
  read -rp "$2${old:+ [$old]}: " answer
  case $answer in '') answer=$old ;; -) answer='' ;; esac
  printf '%s' "$answer"
}
server=$(ask server_id 'Server ID, so new commands appear at once (optional)')
[[ $server =~ ^[0-9]*$ ]] || { echo "A server ID has digits only. Nothing was changed." >&2; exit 1; }
status=$(ask status 'Status text (optional)')
zone=$(ask timezone 'Timezone (empty is America/Toronto)')
[[ -z $zone || -f /usr/share/zoneinfo/$zone ]] || { echo "There is no timezone $zone. Nothing was changed." >&2; exit 1; }

# Through a pipe, because other users can see the arguments of a program.
new=$(mktemp ./.config.XXXXXX)
trap 'rm -f "$new"' EXIT
printf '%s\n' "$token" "$server" "$status" "$zone" |
  jq -Rn --slurpfile old "$config" '[inputs] as [$t, $s, $a, $z] | $old[0] + {token: $t, server_id: $s, status: $a, timezone: $z}' >"$new"
mv "$new" "$config"
echo 'Saved config.json. Next: scripts/run.sh check'
