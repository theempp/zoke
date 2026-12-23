# Server permissions v0.4 · 21 December 2026 (Mac local time)

Run `npm test` on Node 26 with Chrome and the locked development dependencies installed. The full run passed on this Mac. Tests create isolated temporary stores. On the running [local server](http://127.0.0.1:4371/) all four accounts also authenticated, read their own access list, received 403 for a fabricated decision and snapshot write, and signed out. The 12 foreign access lists returned 404. All four local workspace versions were zero before upgrade.

| Verification | Observed result |
| --- | --- |
| [API isolation](isolation.cjs) | 4 owners and 12 directed pairs passed. Foreign paths denied. Foreign decision IDs were rejected even on the caller’s own URL. Owner state, approvals, media and messages survived failed requests and database reopen. Signed-out and expired sessions denied. |
| [Policy tests](permissions.cjs) | Aster, Birch, Clover and Dune passed. Covered unselected and revoked sources, group membership, separate memory consent, disconnected tools, assignment, Chief, collaborative mode, former leaders, invalidated queued work, separate draft consent and stale revisions. |
| Exact actions | Each account denied pending, missing, declined, revoked, stale, mismatched and reused requests. Every payload field was varied individually for direct and delegated attempts, including currency, amount, payee, channel, audience, recipient and content. One of two simultaneous uses succeeded, the other returned 409. Expiry and renewal were exercised with a past timestamp in a policy fixture. |
| [Chrome workflows](smoke.cjs) | Aster and Clover passed at 1440 × 930. Birch and Dune passed at 390 × 930. Covered navigation, setup, profile source grant, Team access, approvals, revocation, dry run, reload, handoff, stale tab, sign-out, search, project and team reuse. [Switching](switch.cjs) covered all 12 directions in one browser profile. |

Compared the approval dialogs in `private/v04-review1440.png` and `private/v04-review390.png` with the [neutral surfaces and chat references](../references/README.md). Both show transaction details, expiry, revocation and one-use controls together. Home captures are in `private/v04-home{width}.png`. The landing draft retains the earlier sample images.

## What is enforced

[Server](../server.cjs) authenticates owners and applies one [command](../policy.cjs) per matching workspace version. Conditional SQLite updates prevent stale or simultaneous saves from double-consuming a decision. Team changes preserve assignments, conversation and decisions while clearing delegated execution rights. Trusted server code selects a leader or delegate for the rehearsal. Worker scope checks require matching workspace, version, group and membership. Quote access defaults off and requires both a profile grant and membership in the original Kite project. Only Chief receives the optional short-summary preference. There is no general app or network tool.

Each server-generated request has a unique decision ID, action payload, group, stable draft ID and draft revision. Approval lasts one hour by local design. The [draft tests](drafts.cjs) verify that editing one proposal leaves its siblings intact. A shared quote change invalidates outstanding payment and contact requests that depend on the quote. The independent launch announcement keeps its decision and original expiry. Expired approvals need fresh decisions. Used requests produce a local receipt only. Reset clears the owner’s sample, including history. Upgrade invalidates legacy client-written decisions, assignments and grants on edited v0.3 workspaces.

## Limits

This is a trusted loopback rehearsal. It has one owner per workspace, one fictional supplier draft, three fixed proposals and simulated workers. No provider, external dispatch, independent worker login, live queue, production audit trail or physical device was tested. Local files remain readable by the Mac account. A future adapter must keep owner sessions out of model input and enforce the same checks at execution. Earlier reports below describe superseded builds.

---

# Local backend v0.3 · 21 December 2026 (Mac local time)

Built from 6543b13. Run `npm ci` then `npm test` with Node 26 and Chrome installed. Tests start loopback servers on ephemeral ports with temporary databases and remove them at the end. The normal server at http://127.0.0.1:4371/ was separately checked for successful login, distinct workspace ID, clean state and logout for each account.

| Check | Expected and observed |
| --- | --- |
| [API matrix](isolation.cjs) | All four owners wrote and read their own snapshots. Each of Aster, Birch, Clover and Dune was denied against the other three. All 12 directions returned 404 for foreign state reads and replacements, search, quote sheet, thumbnail, recording and logout. Owner snapshot and media were unchanged after each attempt. Own searches excluded foreign markers. |
| State coverage | Each snapshot contains projects, agents, chat messages, approval requests and Inbox statuses, draft decisions, notes, memory preference and reminder flags. Whole-object comparisons cover these together. There are no separate message or approval endpoints. |
| Session and storage | Bad credentials, missing cookies, replay after logout and forced expiry returned 401. Foreign origin returned 403. Stale writes returned 409. Closing the server and reopening the SQLite file preserved all four users’ state, search results and media. |
| [Browser switches](switch.cjs) | 12 directed switches in one Chrome profile passed at 390px. Each prior account’s three copied media URLs failed under the next account. Messages and reminder and memory choices followed their owner. No workspace data in localStorage or sessionStorage. |
| [Chrome workflows](smoke.cjs) | Passed at 1440 × 930 and 390 × 930. Repeated the v0.2 workflows below with authenticated saves. Verified sheet content, audio duration, thumbnail decoding, search, two-tab conflict recovery and sign-out in both tabs. Fixed the initial multi-tab harness and consumed error responses before navigation to prevent canceled requests. |

Compared local captures `private/v03-home1440.png` and `private/v03-home390.png` with the [Home, chat roster and surface references](../references/README.md). Home retains the milestone feed and roster, stacking on mobile. Account name and protected media links are new. The public landing draft still uses the original v0.2 sample captures.

## Boundaries

The local server uses salted scrypt verifiers, hashed opaque sessions, eight-hour expiry, HttpOnly SameSite Strict cookies, origin checks and an explicit static file list. Workspace ownership comes from the session. All data shares one SQLite file with logical separation. Use only on a trusted Mac. Local HTTP, generated credentials in a private file, basic snapshot validation and synchronous authentication are for fictional testing only. Already downloaded files cannot be recalled. Saves replace a versioned snapshot up to 1 MiB. Conflicts require reloading and reapplying the unsaved change.

Owners can edit their own simulated approvals. Real tool authorization, agent privileges, uploads, voice capture, OS notifications, model memory, physical devices and the 47 guide scenarios remain unverified. The recording is a synthetic tone. No live agents or external actions are connected.

---

# Local sample v0.2 · 21 December 2026

Passed in isolated headless Chrome at 1440 × 930 and 390 × 930 on this Mac. With Node 20+ and Chrome installed, run `npm ci` then `npm test`. Use `npm run captures` to update screenshots explicitly. The preview itself requires no dependencies.

- [Desktop workspace](../preview/workspace1440.png) and [mobile workspace](../preview/workspace390.png) use the NewAYZO post, roster screenshot, neutral surfaces and Fan portrait studies in the [library](../references/README.md). The Kite shirt illustration is original sample artwork.
- [Desktop landing](landing1440.png) and [mobile landing](landing390.png) use Concept B’s dark background, a capture of the working feed and the earlier step-by-step reference.
- Tested all five tabs for horizontal overflow, shipping input, approval, revision, agent creation, group creation, saving and reusing members, message persistence across reload, Escape and focus return in Settings, project creation, landing images, Downloads navigation and sample setup.
- Supplier scenario uses $25 shipping for North Mill, giving $425 against $437 and $450. Try $40 instead to change the winner to Ridge. Approving a draft never places an order.
- Only the sample calculations, local edits and navigation run. Chief gives scripted tips. Agent permissions and memory are interface choices only. Voice, recordings, OS alerts, real accounts, server authorization, tools, device testing, installer verification and the 47 guide scenarios remain untested or unimplemented. Full keyboard and assistive technology coverage remains open.

Decision 13 · The group chat header follows the compact roster reference. Both viewport tests cover changing coordination, reloading with a selected leader, retaining messages and members, and choosing Chief at project creation. Reusing members starts a new chat in Collaborative mode. The prototype stores the choice locally. Live delegation is pending.

Decision 14 · The compact chat roster and NewAYZO status rows informed the leader rehearsal. In a group chat choose Team leader or Chief and select Simulate leader actions. At both widths, the test verified three internal updates, dismissal without approval, separate decisions for payment, publication and external contact, persistence across reload and a read-only declined request. This is a scripted example with no live enforcement.


Decision 15 · [Desktop handoff](handoff1440.png) and [mobile handoff](handoff390.png). After switching from Otis to Mira, a reload retained the original conversation, task, revision status, roster, requester and three separate decisions. The test compares stored group data before and after, checks that an unrelated project is unchanged, and switches through Chief to Collaborative. Chief remains a member after leading. Existing work keeps its assignee. Historical decisions retain their original attribution.

## Full offline regression on the PC backend

Keep npm test for quick feedback on isolation, permissions, smoke and switch. It stops at the first failure. Run node tools/full.test.cjs for runner checks without a browser.

On the prepared PC use python private/workflow_full.py from this checkout. The local launcher requires the existing Windows Sandbox staging files. It creates a disconnected disposable guest and records logs under ignored private/results. Never reconnect the guest or change the host network. If staging is absent, use a disposable Windows guest with networking disabled at the hypervisor, clipboard disabled, Node 26, locked root dependencies and Chrome staged offline. Copy only the app sources, preview assets, tests, tools, root manifests and comparison guard/isolation helpers. Use fictional data, no profiles, credentials or SDK. Set ZOKE_OFFLINE=1 and OPENAI_AGENTS_DISABLE_TRACING=1 inside that guest, then run npm run test:full. The probe checks the boundary before each program. It cannot create isolation.

The eight results cover six programs. Supplier includes remembered and drafts in that order using shared state. Supplier reports the entire program including cleanup. A nested failure also fails its parent. Never run those exports as standalone programs. Missing nested completion prevents green. Missing Chrome blocks browser programs. A failed preflight leaves remaining programs blocked. Exit 0 requires all eight passes, 1 indicates failure even if other rows are blocked, 2 indicates incomplete coverage without a failure. Missing final JSON means incomplete evidence. Review stderr privately. No comparison replay, Telegram or live delivery is included.
