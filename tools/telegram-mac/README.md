# Zoke HQ on Mac

**Offline hold.** The launcher is for a separately authorized activation. Do not run it for offline checks. It can contact Telegram after a successful local probe.

## Offline checks

Run `node --test test.mjs regression.mjs` in this directory on macOS with Node 22+, Python 3 and the ChatGPT-bundled Codex CLI. Check the Keychain helper with `swiftc -typecheck keychain.swift`. The suite uses disposable fixtures and a real CLI confined by sandbox-exec to a loopback mock. It never opens the live credential store or starts the listener.

The startup gate uses the same GPT-5.5 text catalog, flags, stdin path and JSONL decoder as the planning worker. Only one Responses request with an explicit empty tools array and the expected synthetic answer passes. The probe has a disposable Codex home, dummy authentication and an HTTP loopback endpoint. Production account policy, transport and provider behavior remain untested. Never add integrations, skills or project files to the dedicated worker home.

## Activation order after the hold is lifted

1. Ensure dedicated Mac Codex authentication is available under `~/.zoke-hq-mac/codex`. The worker does not inherit the desktop session. Verify both machines' offline gates first.
2. For **both** bots enable Bot-to-Bot Communication Mode and disable Group Privacy before adding them. Re-add after changes. Use only the owner as creator and the two bots as ordinary members in the private Zoke HQ group. No webhook or competing poller. The Mac requires local attestation of both settings and checks its own privacy via getMe. Neither peer settings nor the historical order can be proved by this script.
3. Pair each computer separately. On Mac use `Zoke HQ.command` for a fresh binding or `./Zoke\ HQ.command pair` for a legacy binding. Old plaintext configurations are refused and never imported automatically. Enter credentials only at the hidden local prompt. Use the one-time group command within five minutes and verify both numeric IDs locally. Successful binding replaces the local configuration and resets state to paused. The credential goes to macOS Keychain. No existing files are migrated by offline tests.
4. Start one listener on each computer. Wait for both paused acknowledgements to /status before /resume. Test /mac, a reply, /pc and /team, then /pause and check /status again. Stop with Control-C. Do not assume a command reached an offline listener.

## Protocol

Only original private group text from 0 through 119 seconds old qualifies. Owner commands are bare. The latest /team opens a ten-minute window starting at the owner's message timestamp. Mac sends round 1 to the pinned PC username and accepts one round 2 from its numeric ID for the same decimal root. Mac then sends a plain summary. Generated commands remain text. Four successful local exchanges are kept in owner-only state. Share only non-sensitive planning text. Pattern filtering cannot identify every secret.

Offsets and consumption are saved before work. Interruptions can drop work. Ambiguous deliveries are never retried automatically. Pause discards outstanding work and cannot recall an already submitted message. Use a fresh request after recovery.
