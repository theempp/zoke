# Offline Bridge · Windows Engineering

**Offline build only. Leave login, setup and run untouched until connection is approved.** No dependencies to install. Requires Windows, Node 22+, Windows PowerShell and native Codex CLI 0.179.0. The launcher also looks for the packaged Codex app if the executable is absent from PATH.

## Check locally

From the project root in PowerShell

```powershell
Set-Location tools\telegram-pc
node --test offline.test.mjs
& '.\Offline Bridge.cmd'
```

Choose **C** for version, help and feature checks. **Q** exits. Tests use synthetic identities, fake Telegram, a fake Codex child, loopback HTTP, a temporary Windows DPAPI file and an exclusive pipe. No login or token needed.

**Evidence · 22 December 2026** — 28/28 offline tests passed with Node 24.20.0. The launcher’s **P** check passed with Windows Codex CLI 0.179.0 in a fresh Windows Sandbox with networking disabled. The guest verified loopback-only interfaces. The real worker sent one synthetic request with an explicit empty tools array and returned the exact random reply through the normal JSONL decoder. The sandbox shut down after the check.

The setup wizard uses one Node console reader with history disabled. A Windows terminal check confirmed that both the Mac ID and PC token prompts accepted dummy values on the first submission without echoing them. Automated tests cover hidden input, editing, history recall, Ctrl+C cancellation, restored console mode and rejection of redirected streams. Each hidden prompt times out after three minutes.

The first probe exposed message_user and goals. The worker now disables both, uses strict configuration and pins a text-only GPT-5.5 catalog in planner.json. GPT-5.4 was missing from this CLI’s bundled metadata and triggered a fallback warning. The feature listing still reports unified_exec enabled despite its disable flag. The observed provider request advertised zero tools, including zero shell tools.

**Repeat the disconnected check** with **P** or the following PowerShell command in this directory. It requires Windows Sandbox with wsb.exe already available. The runner stages only Node, Codex, guest.mjs, probe.mjs, worker.mjs and planner.json under .probe, outside Git. It shares those files read-only and receives a pass marker separately.

    node disconnected.mjs (Get-Command codex.exe).Source

**Limits** — Run repeats the loopback check on the host before Telegram. Any advertised tool, absent tool list, unexpected request, wrong reply or failed process blocks startup. This verifies the local mock provider path only. A signed-in provider, managed configuration and live model availability remain unverified. JSON event checks reject tool results but cannot undo actions. No sign-in, real credential entry, BotFather changes, Telegram API calls, pairing or cross-device delivery were tested. PC identity remains unknown until getMe succeeds.

## Once approved

Double-click **Offline Bridge.cmd** for each step. The menu separates sign-in, pairing and polling.

1. **L** signs in through Codex using a dedicated profile under `%LOCALAPPDATA%\ZokeHQ\TelegramPC\planner`. Keep it free of instructions, skills, plugins and servers. This profile uses Codex's own login storage. Do not paste credentials into chat or commands.
2. In BotFather enable **Bot-to-Bot Communication Mode** and disable **Group Privacy** for **both** bots before adding either to a fresh private group. Use a dedicated group with only you and these two bots. Each bot must receive the owner's commands independently.
3. **S** asks locally for the Mac username, only the decimal digits before the Mac token's colon, then the PC token. Numeric ID and PC token entry are hidden. Never supply a Mac token. The wizard checks the PC's getMe identity, token prefix and group privacy. Only share the displayed PC @username and numeric ID with the Mac operator. Mac settings and identity require independent confirmation.
4. Add the bots, give the PC bot minimal administrator rights for membership updates, type PAIR locally, then send the displayed one-time `/pair CODE` yourself in that group. The 128-bit code lasts five minutes. Verify your numeric owner ID and negative group ID locally before typing BIND. A rejected candidate ends setup. Successful setup stops without starting the bridge. Reopening S with an existing binding shows the stored PC identity.
5. **R** checks isolation, rechecks PC identity and private group, then starts long polling. Stop with Ctrl+C. Keep other pollers and webhooks off for this token. See the privacy lock below.

## Privacy lock

Use a dedicated private group containing exactly the human owner, the PC bot and the Mac bot. Make the PC bot an administrator before pairing for membership updates. Grant the least rights available. The bridge never invites, removes or promotes anyone.

The PC checks group visibility, member count, all three numeric IDs, bot names, roles and PC administrator status before and after local confirmation, at startup, after every update batch (including empty polls), before planning and before every reply. Public usernames, linked chats, location-based groups and unverifiable membership fail the check. Membership events, joins, departures, changes to the PC bot’s role and migrations stop the whole batch.

On a detected change, an inconclusive check or loss of the update stream, the PC stops polling, cancels active work and pending sends, clears the queue and open round, and saves a privacy lock. A network outage can therefore require re-pairing. No group notification is sent. Restart and /resume cannot unlock it. Once safe and authorized, verify the roster and privacy locally, open S, type REPAIR and complete a fresh pairing. Legacy bindings also require this step.

These checks are snapshots. A change between the last check and delivery cannot be ruled out. A send Telegram already accepted cannot be recalled. A temporary change with no delivered event may go undetected. The lock protects the PC only. Stop and verify the Mac independently.

## Mac v1

| Owner input | PC behavior |
| --- | --- |
| `/pc TEXT` or ordinary reply to PC | One plain planning response |
| `/team TEXT` | Save topic and decimal owner message ID as ROOT. Wait up to ten minutes from the owner message timestamp. New team requests cancel older rounds. |
| `/pause` | Abort active work, drop pending work and context, persist pause |
| `/resume` | Accept new work only |
| `/status` | Local status |
| `/mac` or addressed owner commands | Ignore |

Only the pinned numeric Mac bot may send `/sync@PcBotUsername ROOT 1 TEXT` for an open round. The PC username matches case-insensitively. PC sends at most one `/sync@MacBotUsername ROOT 2 TEXT` covering assessment, dependencies and tests. Mac owns the plain final summary. No retry or sync on error. Generated text is limited to 2,400 UTF-16 units. No Markdown parsing, link previews or command dispatch from model output.

## Operating limits

- Fresh means less than 120 seconds old with no future timestamp. Keep the PC clock synchronized. Only original text counts. Sender chat, forwarded, edited, anonymous and indirect messages are excluded.
- One Windows named pipe locks the poller. The encrypted `%LOCALAPPDATA%\ZokeHQ\TelegramPC\binding.dpapi` holds the token, identities, offset, message counters, pause flag and open round. A flushed temporary ciphertext replaces it before work. Only the same Windows user can decrypt it through DPAPI. Software running as that user remains trusted. Never commit or share runtime files.
- One active job plus eight pending. Overflow is dropped. Controls bypass generation. Each job has a 120-second deadline. Polling uses 20-second waits. A crash, cancellation or ambiguous delivery can lose a response. Already accepted sends cannot be recalled. Restart preserves an unconsumed open round and drops queued jobs. Three short successful exchanges stay in RAM until pause or exit.
- Only use shareable planning text. The model receives topic, optional Mac proposal and short PC history through stdin. The bridge excludes identity metadata and credentials and rejects common secret patterns. Arbitrary secrets in free text cannot be reliably identified. Telegram and the signed-in model service receive their respective live traffic after activation.
- The worker uses a fresh empty temporary working directory, minimal environment, pinned gpt-5.5 model, read-only sandbox, no approvals, disabled web search, apps, shell, subagents and other integrations. It accepts no paths, flags, executables or actions from chat. A CLI version change requires another isolation review.
