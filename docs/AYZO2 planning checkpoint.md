# AYZO2 · Interview checkpoint · 21 December 2026

**Decision 15 settled.** Enzo authorized a local, clickable workspace and landing draft with fictional data. Keep Grok Bot as a reference. Ask one short question at a time with the recommendation first. No migration, live operations or pilots. Dicktator remains separate.

AYZO2 helps someone go from “I have an idea” to a useful result with a team they create. A beginner can get advice or discover a direction. A person with a specific job can get straight to work. Keep the next action obvious, use plain language and reveal details when needed.

## Decisions from the interview

| Decision | What the user experiences |
| --- | --- |
| 1. Four private workspaces | Enzo and three friends use the same interface independently and report bugs. Each has their own agents, projects, data, connections and feed. |
| 2. Hybrid feed | Home shows major milestones as posts. A thread holds replies, small steps, screenshots and screen recordings. Each team and project has a group conversation with its own context, rules, preferences, workflows, skills, tools and resources. |
| 3. Smart notifications | Alert for approvals, blockers, scheduled reminders and finished jobs. Routine updates stay in the feed. |
| 4. Short onboarding | Help beginners choose useful work. The agent’s role and name follow its setup. Templates and advanced manual creation remain undecided. |
| 5. Discovery, coaching and execution | Help people find ideas, test assumptions, learn and do the work across business, creative, educational and personal projects. Avoid extra widgets, buttons and up-front settings. |
| 6. Permanent Chief | Each person can personalize their assistant’s name and appearance. Chief helps them get started, advises them and coordinates their agents. Home stays the feed. |
| 7. User starts creation | Click **+** each time to repeat only agent onboarding. Chief never adds agents automatically. |
| 8. Opening screen | Show four personalized job suggestions and a text box for a custom request immediately. |
| 9. Workspace-wide suggestions | Wherever + opens, use that person’s approved memories, preferences, rules, projects and ongoing work across their workspace. Keep the four testers separate. |
| 10. Job-specific access | A new specialist can read the job, selected project sources and relevant approved preferences. It must ask before expanding access. |
| 11. Self-directed setup | Users learn by experimenting. They choose how to configure agents, install and use skills, connect tools and organize work. Chief teaches when asked. No preset team leader was chosen. |
| 12. Group chat first | Start a group chat, select agents and describe the job. Saving the team for later is optional. |
| 13. Team coordination | Collaborative is the default. Users can switch to Team leader and choose a member, switch to Chief, or return to Collaborative at any time. |
| 14. Leader authority | Team leaders can assign tasks, coordinate agents and request revisions independently. They must get user approval before spending money, publishing anything or contacting anyone outside the team. |
| 15. Automatic handoff | When leadership changes, the new leader inherits the conversation, assignments, progress and pending decisions automatically. The former leader stays as a regular team member. |

**The key distinction.** A person could open + inside a clothing project and see a suggestion for their real estate work. This decision covers how AYZO suggests work. Seeing a suggestion gives the new specialist no additional access. Keep account access, permission to take external actions, approval of an exact draft and approval of each lasting memory separate.

## One possible first job

An owner types “Help me launch a clothing brand.” Show four suggestions such as comparing competitors, finding suppliers, shaping an identity or planning a launch. Ask for clarification only if needed. Preview a name, role and first task before creation. Keep optional settings in the profile. With no history, offer simple starter ideas. These details and the suggested one-minute setup target still need testing.

A research agent might post “Compared five brands” on Home. Its thread shows sources, screenshots and steps. A missing input triggers a blocker alert. A completed report triggers a completion alert. Test that a different pilot account cannot access the post, thumbnail, recording, file or notification even with a direct link.

## Design and delivery references

- Preserve every original website, landing page and app version. Compare the old pages, dark Concept B and a new download direction together before changing anything. Keep Talk to Chief, Cabinet, Fan, Pocket Pin, Mobile Briefing and Kite studies available as references. The feed and configurable agents supersede the older Chief-first home and fixed roster for AYZO2. No new visual treatment has been approved.
- The [NewAYZO board](https://www.pinterest.com/emailmeenzo/newayzo/) showed 26 previews during research. Eight individual pins informed the study. Consider [compact workflow posts](https://www.pinterest.com/pin/702209766944674511/), [status rows](https://www.pinterest.com/pin/750201250457405517/), [agent progress](https://www.pinterest.com/pin/1130122100248451616/), [live previews](https://www.pinterest.com/pin/445012006954259503/), [project lists](https://www.pinterest.com/pin/449445237835493446/), [character-led setup](https://www.pinterest.com/pin/863424559859554673/), [personal profiles](https://www.pinterest.com/pin/233976143137285015/) and [modular surfaces](https://www.pinterest.com/pin/1130825787723851257/). The supplied screenshot adds roster, messaging, voice-note and meeting patterns. Revisit Bops with the actual demo. Wispr Flow remains a dictation reference.
- Plan direct Windows and Mac downloads, pinning to taskbar or Dock, mobile and a shared backend with separate workspaces. Prior iPhone-first Expo and React Native work is context. Backend, release order, voice handoff and distribution remain open. Preserve the iPhone build pause and all pilot and live activity holds.

## Migration audit and proposed workflow

AYZO at ef86641 had 2,382 tracked files, including 1,463 under evidence and 527 under private. Desktop/AYZO2 was empty. Start clean when authorized. Review files individually for ownership, dependencies and private data. Leave machine settings, secrets, recordings, personal notes, old builds and generated material behind.

- **Reuse candidates.** Study the ten Pocket Pin tool behaviors in `backend/agents.cjs`, draft revisions, scheduling, reminders and approvals. Separate permanent IDs from names. Build feed posts from verified events and avoid exposing raw instructions. The local Node and SQLite trial assumes one fictional owner session per business. Studio, voice, Windows and mobile are separate experiments.
- **Tests.** Adapt `backend/store.test.cjs` for isolation, revocation, stale edits, approval and retries. Use `trial/agents-check.cjs` for browser scenarios. Add four-account and attachment checks. Keep pricing and schedule cases if needed.
- **Skills.** Review ayzo-screen-audit, ayzo-interface-motion, ayzo-kinetic-type, break-ui, interrupt-ui and fix-layout-shift with attribution. Keep teammate-voice as a reference. Leave the agency pilot separate. All source holds in AGENTS.md continue, including grilling and the dormant ECC adaptations.
- **Connections.** The 1,040 historical names in `tools/connector-tools.json` confer no grants. Select integrations from actual jobs. Specify inputs, output, tool access, cost limits, review and failure behavior per skill.
- **Working proposal.** One decision log, one user story at a time, fictional tests for success and failure, then a versioned result. Consider voluntary bug reports with a preview of evidence before sharing. No rollout approved.

## Grok Bot reference

A bot can be the interface someone talks to. An agent can decide the next step, use permitted tools and check results against a goal. A product can be both. See [Grok’s bot guide](https://docs.grok.com/grok-bot/bots) and [Anthropic’s distinction between workflows and agents](https://www.anthropic.com/research/building-effective-agents).

The [primary bot guide](https://learn.grok.com/learn/course/introduction-to-grok-bot/meet-grok-bot/set-up-your-primary-bot) describes proactive suggestions. The [product walkthrough](https://grok.com/product/bot) shows delegated work and handoffs. The [marketplace example](https://x.ai/bot/marketplace/bots/haggle-bot) separates skills, memories, routines and integrations. No verified evidence established a universal scan or a fixed number of suggestions for every new Grok Bot.

Research is complete. See the [guide comparison](AYZO2%20guide%20comparison.md) and [Grok guide index](AYZO2%20Grok%20guide%20index.md). Proposed tests remain unrun.

## Still open

- Define Chief’s limits, naming, profiles, cross-project membership, solo, duo, trio and superhero behavior, and cross-team handoffs.
- Decide how reminders and approvals appear, how to capture, redact and retain media, and how to report bugs privately.
- Select the first pilot job, models, provider budgets, connectors, voice behavior, reliability checks, migration list and release milestones. The founder brief in the original AYZO repository retains earlier project history.
