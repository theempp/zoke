#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p private/comparison
exec env -i PATH="$PATH" HOME="$HOME" TMPDIR="${TMPDIR:-/tmp}" ZOKE_OFFLINE=1 OPENAI_AGENTS_DISABLE_TRACING=1 /usr/bin/sandbox-exec -p '(version 1)(allow default)(deny network-outbound)(allow network-outbound (remote ip "localhost:*"))' "$@"
