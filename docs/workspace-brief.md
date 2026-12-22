# AYZO2 workspace and agent feed

AYZO2 helps people find an idea, learn how to pursue it and put AI agents to work on it. The same product supports starting a business, building a personal project, learning a skill or making something creative.

**Fifteen decisions settled.** Users direct setup and can ask Chief for guidance. Specialists start with job-specific access. Users form groups in chat and can save teams. Collaborative is the default. Users can switch to Team leader and choose a member, switch to Chief, or return to Collaborative at any time. Team leaders can assign tasks, coordinate agents and request revisions independently. They must get user approval before spending money, publishing anything or contacting anyone outside the team. When leadership changes, the new leader inherits the conversation, assignments, progress and pending decisions automatically. The former leader stays as a regular team member. The [local prototype](../preview/app.html) uses fictional data. See the [checkpoint](AYZO2%20planning%20checkpoint.md).

# In scope

- **Four independent workspaces.** Enzo and three friends test the same interface independently and report bugs. Each works privately with their own agents. Projects, messages, recordings, notifications, app access and memories stay separate. Test that one person cannot open another’s attachment even with its link.

- **Discovery, coaching and execution.** Help beginners explore ideas, question assumptions, set goals and learn while agents do the work. Support people who already know what they want to accomplish.

- **Permanent personal assistant.** Each person gets a Chief whose name and appearance they can customize. Chief guides setup, helps the person decide what to do next and coordinates their agents. The feed stays on Home.

- **Simple screens.** Keep the next action clear. Use short language and reveal extra controls when needed. Avoid crowding Home, conversations or setup with competing widgets, buttons and instructions.

- Audit AYZO before starting a clean repository in Desktop/AYZO2. Preserve the original sites, landing pages and interface versions. Identify which resources, skills, tests, tools and connections are worth carrying over.

- **Hybrid Home feed.** Agents publish a post for each major milestone. Open the thread for individual steps, screenshots, recordings and replies. Home also shows reminders, notifications and work that needs attention.

- **Smart notifications.** Send a desktop or phone alert for an approval request, a blocker, a scheduled reminder or a finished job. Keep other updates in the feed. For example, a homepage preview appears quietly. A request to approve it triggers an alert.

- Give each team and project a group conversation with its own context, preferences, rules, workflows, resources, tools and skills. Keep approval for long-term memory separate.

- **Add an agent with +.** The user starts each new agent by clicking +. This repeats just the short agent setup. The user decides what kind of agent to build and what it should accomplish. Chief remains available and never adds agents automatically.

- **Profiles.** Name each agent during setup. Give agents and people distinct profiles. Use Grok Bot, the chat example and [NewAYZO](https://www.pinterest.com/emailmeenzo/newayzo/) as design references.

- Plan direct desktop downloads for Windows and Mac, pinning, mobile and shared data. Keep the current pilot, device and live activity holds in place.

[Migration audit and visual references](migration-audit.md)

# Agent setup after +

1. **Choose a job.** Wherever the user opens +, show four suggestions and a text box immediately. Use approved memories, preferences, rules, projects and ongoing work across that person’s entire private workspace. A user in a clothing project might see a job for their real estate project. With no history, show starter ideas.

2. **Proposed follow-up.** Ask about the first result only if it is unclear. For example, “Help with my clothing brand” could lead to “Compare brands, plan a launch or write product descriptions?” Skip this step for a clear request.

3. **Proposed review.** Show an editable name, role and first assignment with one Create agent button. Keep advanced settings in the profile. Ask separately for app access, external actions and lasting memory.

[Grok’s primary bot](https://learn.grok.com/learn/course/introduction-to-grok-bot/meet-grok-bot/set-up-your-primary-bot) suggests work. [New bots](https://docs.grok.com/grok-bot/bots) have separate memories with some shared facts. AYZO uses a four-choice opening with room to write a custom request.

# Open questions

- Access to connected apps and permission to act remain separate. How should Home display pending decisions and reminders?

- How should names, roles, Chief, team sizes, tools and approved memories work when one agent joins several projects?

- Which existing components should transfer? What first job will prove the workflow, and how will we test quality, cost, permissions and voice before release?

- How should testers report problems, share selected evidence and receive fixes without exposing their work?
