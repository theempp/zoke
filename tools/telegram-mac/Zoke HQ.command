#!/bin/zsh -f
set -eu
umask 077
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
unset NODE_OPTIONS NODE_PATH
mkdir -p "$HOME/.zoke-hq-mac"
mode=listen
if [[ ! -f "$HOME/.zoke-hq-mac/config.json" || "${1:-}" == pair ]]; then
  mode=pair
fi
exec /usr/bin/lockf -t 0 "$HOME/.zoke-hq-mac/listener.lock" node --input-type=module -e 'import {main} from "./run.mjs"; await main(process.argv[1])' "$mode"
