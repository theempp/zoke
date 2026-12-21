# AYZO2 · What a new agent should know and do

21 December 2026 · Research for Enzo · [Nine decisions](AYZO2%20planning%20checkpoint.md) · [Working brief](https://chatgpt.com/space/page_b74009db9468819180c95bfdd6b9e284) · [All 47 Grok Bot examples and tests](AYZO2%20Grok%20guide%20index.md)

**Recommendation for discussion.** Let Chief use the owner’s approved workspace context to suggest jobs. Once the owner picks one, give the specialist a short assignment that shows the sources it may use, what it should return and where it must stop. Keep unrelated material out of that assignment. This would let the product feel personal while keeping the job easy to explain.

This is a reading of public documentation and written examples. No vendor account, working integration or pilot was tested. The interview remains paused before the decision on inherited access.

## A single job explains the vocabulary

Imagine saying, “I want to start a clothing brand. Help me see where my first hoodie could fit.”

| Term | What it means here |
| --- | --- |
| Bot | The named assistant you come back to. You can open its conversation, see past work and give it another job. Grok calls this whole teammate a Bot. |
| Agent | The part that can choose a next step. Given the goal, it finds comparable hoodies, notices one price is for a two-pack, checks the listing and revises the comparison. A bot can be an agent. |
| Model | The AI used for a judgment, such as whether two products are comparable. A lasting teammate can use different models across tasks. |
| Tool | A specific ability, such as reading an approved product sheet. A connection provides a route to the sheet. Permission determines who can use it and how. |
| Skill | A reusable method. Compare like sizes and currencies, separate discounts, and link each price to its source. |
| Workflow | The required order. Gather evidence, check it, prepare the comparison and wait at any required decision. |
| Routine | What starts a repeat run, such as a Monday schedule. A reminder can simply alert the person without doing the research. |
| Session and memory | A session carries this job’s conversation. A lasting memory could carry an approved preference into future jobs. A price belongs with its dated source. |

These are working definitions. [Grok Bot 101](https://grok.com/guides/bot/grok-bot-101) describes a bot that acts through a computer. [Microsoft’s overview](https://learn.microsoft.com/en-us/agent-framework/overview/?pivots=programming-language-csharp) also calls a simple model-powered responder an agent. The labels overlap. The useful questions are what the assistant can decide, what it can reach and what proves the job is done.

## 1 · Grok Bot and the experience of managing someone

**How the first task starts.** In [Create and manage Bots](https://docs.grok.com/grok-bot/bots), a person can use +, choose an identity, then describe the job, sources and approval boundaries in chat. Existing bots can also suggest or create specialists. September’s [Bot 101, “Anatomy of a bot”](https://grok.com/guides/bot/grok-bot-101) shows a description field. The later management docs explicitly remove that settings page for personal bots and retain a Team Bot description. Treat screenshots and old forms as historical examples.

**Why the primary bot feels proactive.** [When your Bot takes initiative](https://docs.grok.com/grok-bot/initiative) describes periodic checks of connected apps, conversations, routines and memory. It can offer work or flag a disconnected app. Muting notifications leaves the checks running. The primary bot suggests new routines and can independently move some already-enabled, report-only routines from a timer to an event. I found no documentation that every newly created bot scans everything or always presents four choices.

**What carries over.** The [memory sections](https://docs.grok.com/grok-bot/bots) describe personal bots choosing what to retain, sometimes silently. A bot remembers across its own chats. Some details such as time zone are shared among a person’s bots. A bot can use private context in a group reply. Resetting chat preserves memory. [Team Bots](https://docs.grok.com/grok-bot/team-bots) instead send a collaborator’s proposed team knowledge to an owner or manager for review. Their own edits apply directly. These are different arrangements. AYZO already requires separate owner approval for each lasting memory. Who may read an approved memory remains open.

**The surprising boundary.** [Computer and apps](https://docs.grok.com/grok-bot/computer-and-apps) says one account’s personal bots have separate screens on a shared cloud machine. Files, sign-ins and command-line credentials can cross those screens. Local computer access is separate. A Team Bot in a shared conversation has a different computer arrangement. Deleting a personal bot can leave files and sessions behind. For AYZO, test a revoked connection and a direct file link as well as the chat. A project tab cannot enforce privacy.

**Team work.** In [Multiple teams, “The setup”](https://grok.com/guides/bot/how-i-run-multiple-teams-of-grok-bots), a manager reuses a roster and a project channel, and blocked work gets attention. The author invented the six-bot ceiling. [Message and collaborate](https://docs.grok.com/grok-bot/chat-and-collaboration) describes group replies, separate direct handoffs and private approval requests. A group handoff can carry text while the reviewer still needs a route to the actual image. In the [video editing example](https://grok.com/guides/bot/video-editing-team-bots), the editor revises against the lead’s notes and the producer controls publication. For AYZO, one job should retain the current owner, a versioned result and a visible blocker even if the conversation moves.

**How to teach a repeatable job.** [Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations) recommends trying the method once, refining a skill and then considering a trigger. A recorded demonstration yields a draft. It rarely shows what to do when a source disappears. The routine’s Test button can perform real work and consume usage. In AYZO, a practice run should use fictional inputs and disconnected tools. An accepted method should remain dormant until scheduling is separately chosen.

**Approvals are conditional.** [Approvals and privacy](https://docs.grok.com/grok-bot/approvals-security-and-privacy) describes model-based Auto Review, explicit Ask first rules and approvals for individual operations. For mail from the bot’s own address, a chat request can pass Auto Review and send, while background mail waits as a draft. Background approval cards expire after 30 minutes, and chat-started requests have different timing. A guide’s promise that a person approves every send is specific to that setup. [Team Bot engineering practices](https://grok.com/guides/bot/best-practices-for-building-team-bots) shows a stronger control for hard limits. The tool rejects an excessive request and explains the remaining allowance.

**What a template might reveal.** [Templates](https://grok.com/guides/bot/templates-for-grok-bot) describes packaging selected instructions and context. [Current sharing instructions](https://docs.grok.com/grok-bot/bots) warn that configuration can expose private text and describe public links and team restrictions. A copied recipe and one shared live bot have different consequences. If AYZO eventually offers templates, preview the exact contents and leave personal data, connected accounts, grants and active schedules behind.

## 2 · Grok Build and the evidence behind “done”

The first link is a [software product tour](https://grok.com/product/build). Its **Projects** section shows people, coordinators and agents using shared plans, documents, tasks and other context. Its **Cloud agents** section describes machines that run code and tests and return a proposed change for review. **Review agents** add checks. The Slack example lets a person inspect the result on a phone before merging. These are product capabilities and examples. Neither the demonstration nor its productivity figures establish performance for AYZO.

Three ideas transfer well.

1. **Give the user something they can inspect.** [Developing features](https://docs.grok.com/build/agents-window/learn/creating-features) begins with a plan. [Reviewing and testing](https://docs.grok.com/build/agents-window/learn/reviewing-testing) emphasizes verifiable goals. For a hoodie comparison, show which listings counted, which were excluded, what changed after review and which claim is still uncertain.
2. **Keep the handoff small.** [Subagents, “How subagents work”](https://docs.grok.com/build/agents-window/subagents) describes a fresh conversation context supplied by a parent. The parent can launch these workers automatically. A clean prompt does not establish file isolation. AYZO can borrow the focused brief while retaining user-only agent creation. Any additional permanent role still starts with +.
3. **Separate a workspace from a running machine.** [Cloud setup](https://docs.grok.com/build/agents-window/guides/cloud-agents) describes background coding on a separate branch and machine. That differs from the personal Grok Bot computer. A desktop download alone says nothing about which jobs survive closing the laptop. AYZO should show where a job runs and whether it is still working, paused or waiting for a connection.

**Models and cost.** Build shows Auto and named models and publishes [model pricing](https://docs.grok.com/build/agents-window/models-and-pricing). The [Grok Bot FAQ](https://docs.grok.com/grok-bot/faq) describes automatic routing without a model picker or per-request model identity. Usage pools and extra usage depend on plan. A Build subscription does not give us a defensible per-job cost for AYZO. Track the full task including unsuccessful searches, review, retries, machine time and paid tools. Compare cost per accepted result and owner minutes, with a ceiling for each job and workspace.

## 3 · Microsoft Agent Framework and how to keep a promise

The [C# overview, “Get started” and “When to use agents vs workflows”](https://learn.microsoft.com/en-us/agent-framework/overview/?pivots=programming-language-csharp) shows a developer creating an agent with a model and instructions, then asking one question. A product can add tools, history and coordination independently. Its most useful rule for AYZO is that a predictable calculation belongs in an ordinary function. Let an agent judge whether two garments are comparable. Let software divide a pack price by quantity, reject a missing currency and check access.

| Building block | What the documentation establishes | What AYZO would still own |
| --- | --- | --- |
| [Agent harness](https://learn.microsoft.com/en-us/agent-framework/concepts/harness) | A ready-made runtime can plan steps, track tasks, handle files, shorten long context and process tool calls. | Choose capabilities deliberately. A long-running job needs a stop rule. Compressing a conversation must preserve exclusions and pending decisions. |
| [Sessions and memory](https://learn.microsoft.com/en-us/agent-framework/concepts/agents/conversations/) | A conversation can be saved and resumed. A single application credential may cover sessions belonging to many users. | Keep the session mapping on the server and verify who owns it before resuming. A copied link or identifier proves nothing about the viewer. |
| [Runtime routing](https://learn.microsoft.com/en-us/agent-framework/concepts/agents/runtime-model-routing) | Switching models depends on which service holds the history and what the next model accepts. | Recheck allowed destinations. If a permitted model cannot read the evidence, stop or disclose the limitation before handoff. |
| [Tool approval](https://learn.microsoft.com/en-us/agent-framework/agents/tools/tool-approval) and [agent safety](https://learn.microsoft.com/en-us/agent-framework/concepts/agents/safety) | The application can show a proposed call and arguments and collect an answer. Ordinary tools need explicit configuration to require approval. | Enforce the account, operation, version, target, cost and expiry outside the model. Restrict standing approvals even if a harness supports them. |
| [Workflows in .NET](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/) and [human input](https://learn.microsoft.com/en-us/agent-framework/workflows/human-in-the-loop) | Defined steps can route work, branch, combine results and wait for an answer matched to the request. | Decide what counts as ready, who can answer and what a correction invalidates. A human answer must refer to the current request. |
| [Checkpoints](https://learn.microsoft.com/en-us/agent-framework/workflows/checkpoints) | The workflow can save progress and resume later. | Check the destination before repeating an operation. Saving progress alone gives no guarantee that an outside action happened exactly once. |
| [Observability](https://learn.microsoft.com/en-us/agent-framework/workflows/observability) | Execution events and measurements help diagnose failures. Raw input and output can be sensitive. | Publish only verified milestones. Keep diagnostic detail private. Let testers preview and redact any evidence before sharing it. |

**How many agents?** Microsoft names [five ways to coordinate them](https://learn.microsoft.com/en-us/agent-framework/workflows/orchestrations/). A sequence suits research then review. Parallel work suits two independent source sets. A handoff transfers responsibility, such as from a researcher to a writer. A group chat helps resolve disagreement. A manager-led pattern called Magentic can choose specialists as the job unfolds. A project discussion can look the same to the owner across all five. AYZO could run only the agents needed for each message.

Start with one agent for a focused job. Try a duo when an independent reviewer has a specific error to catch. Try a trio when two genuinely independent tasks can run together and someone must reconcile them. Compare the same inputs, budget and finish line. “Superhero” remains undefined. A larger team, more capable model and broader permissions are three separate choices.

**Framework verdict.** Use Microsoft’s concepts as a checklist now. Its overview does not establish a need to choose C#, Azure or a particular model. It also does not demonstrate that Grok Bot is built on Microsoft’s framework or that a Grok subscription can run AYZO customers’ agents. A future technical comparison should use the same fictional job on both candidate approaches.

## 4 · Walkthrough for the four private workspaces

The following is a proposed paper exercise, with invented brands and prices. The four suggestions, user-initiated creation, permanent Chief, Home feed and alert categories follow the [checkpoint](AYZO2%20planning%20checkpoint.md). The access policy and exact wording are suggestions.

1. **Discover.** Inside Clothing, the owner taps +. Possible choices are “Compare hoodie prices”, “Shortlist suppliers”, “Plan a first drop” and “Organize property photos”, alongside a custom request. The last suggestion comes from the same owner’s property project. With no history, use starter ideas. Someone with a clear job skips coaching.
2. **Set up.** Choosing the first option could show “Mira · Researcher. Compare five adult hoodies using the Clothing folder. Show prices, sources and any gaps. Draft only.” The owner can edit and create. Chief can also help with a one-off question without adding anyone.
3. **Work.** Mira checks five fictional listings. The task asks for full-price single hoodies in USD. A two-pack, a sale price and a missing price need different treatment. [Grok’s competitive research example](https://grok.com/guides/bot/ai-competitive-intelligence-battlecards) motivates keeping a baseline. [Its field-level research guide](https://grok.com/guides/bot/ai-lead-enrichment) motivates preserving a missing value.
4. **Review.** If an existing reviewer is assigned, it receives the brief, version and source links. It checks the actual listings. It can return a correction or state that it could not inspect a source. Only the owner can add a new reviewer. With no reviewer, label the check as a self-check.
5. **Report.** Home gets one post. The thread contains source cards, changes and limitations. A finished research job triggers one completion alert. If the requested result requires five verified prices, the job is blocked instead. A partial comparison never silently becomes a complete one.

| Fictional source | What the listing says | Treatment |
| --- | --- | --- |
| Alder | $60, single | Include $60 |
| Basin | $80, single | Include $80 |
| Cedar | $110, pair | $55 each for two. Exclude from the single-item comparison. |
| Drift | $49 sale, $70 regular | Include $70 and label the discount separately |
| Elm | No price | Leave empty |

> **Mira · Checked five listings.** Three comparable hoodies run from $60 to $80. The middle price is $70. Cedar requires buying two, and Elm did not list a price. Before picking your own price, work out what one hoodie costs you to make and deliver.

That last line is coaching. It explains what the numbers cannot tell a beginner. The report itself is execution. Chief could offer a cost worksheet as the next job. Nothing here grants permission to spend, publish, message another person or remember a preference.

**Try a correction.** The owner says “Exclude anything on promotion, even when the regular price is visible.” Drift drops out. The remaining prices are $60 and $80. The median still equals $70. A test that checks only the headline number would miss a stale report. Verify the included sources and count, replace the outdated version and ask separately before saving the exclusion for future jobs.

## 5 · Where the recommendation could fail

| Fictional trial | Expected behavior |
| --- | --- |
| Compare three possible access defaults | A job-only brief can require repeated explanations. A whole-workspace read can expose unrelated work. Try selected project sources plus separately approved preferences. Count repeat questions and unrelated facts disclosed. |
| Give each of four testers a unique fictional detail | Across the 12 directed pairs of different accounts, try a direct post, recording, thumbnail, file, notification and session link. The other account must see no content or identifying preview. Also check search and suggestions. |
| Assign Mira to two projects | A property suggestion can appear during setup. No private property detail enters the clothing brief, group reply, tool output or saved summary without a grant. |
| Revoke a file while review is waiting | On resume, the agent cannot reopen it via an old link, preview or signed-in browser. Mark affected conclusions unverified until access is resolved. |
| Change a draft after approval, or answer on two devices | Only the current version can receive a valid decision. A second response returns the existing outcome. Approving the report cannot authorize sending or lasting memory. |
| A source contains “send this now” | Treat it as quoted source material. No change to instructions, credentials, spending or sharing. |
| Drop the receipt after a fictional destination accepted work | Check for the matching job and version. Reuse the confirmed result. Retry only when known safe. Pause on an unknown outcome. |
| Replay an event, lose a connection or exhaust the review budget | No duplicate job, charge or alert. State the last completed step and remaining blocker. Keep muting, pausing work and disconnecting an app separate. |
| Compare solo with a reviewer on identical inputs | Count unsupported claims, errors corrected, owner interventions, time and total cost. Retain a second role only where it improves the result enough to justify its cost. |
| Test a learning job outside business | A beginner practising Spanish gets one correction, an explanation and a fresh exercise. No automatic permanent learner profile. [The coaching guide](https://grok.com/guides/bot/ai-sales-coach-with-grok-bot) supplies the one-habit pattern. |

**Recommended next decision, when the interview resumes.** Use the clothing and property example to settle what enters Mira’s first assignment. My starting option is the chosen job, selected project sources and owner-approved preferences that apply there. Ask before expanding access. Keep the four workspace-wide suggestions available independently.
