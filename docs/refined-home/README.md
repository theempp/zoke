# 04 Refined · Approved desktop Home

Selected on 24 December 2026. This supersedes the separate Pulse Home and Quick entry points in the desktop design. Arc navigation stays. Open Projects, Reviews, Team or Schedule from the top bar. Use All pages for setup. The wordmark returns to Home.

## Run on Windows

From this directory with Node 24 and Chrome installed, run the following commands.

```powershell
npm ci --ignore-scripts
npm run build
npm test
Start-Process .\index.html
```

The build produces a standalone offline preview. It uses fictional work, in-memory drafts and simulated agent runs. Reload resets it. Chrome controls placement of the optional pop-out. No provider, native overlay, account or real file access is connected.

## Acceptance checks

- Open directly to one Home. The root banner spans the chat. Changing projects restores each draft. The model picker stays clear of Send.
- Switch agents, set up a team and attach a resource. Empty prompts cannot start work. Return from a project to Home with its files.
- Open a pending review or expand updates, filter running work and inspect a run. Pause and resume from the notch. Quitting clears the widget.
- Keep production changes with Foundation. See the [Windows test plan](PLAN.md) for real execution, recovery and installation criteria.

## Visuals handoff · 24 December 2026 UTC

PC Visuals prepared this isolated design on codex/refined-home from origin/main 3b1c9ea. Only docs/refined-home is in scope. The source and lockfile reproduce the preview. Generated HTML, test captures and personal reference collections stay local. An earlier comparison found wordmark spacing drift. Restoring the original link styling produced identical opening renders at 1440 and 390 pixels. The wordmark now returns directly to Home.

Local self-checks used Windows, Node 24.20.0 and Chrome. A clean install with cached dependencies, build and browser suite passed at 1440, 320, 390 and 900 pixels, including a separate desktop pop-out. Independent QA, physical devices, native Windows behavior and live execution remain unverified. No production integration or deployment.

The workspace carries forward Timeline, Proof, Duet and the sample calendar. Assets include project character sheets, Unsplash sample images, Manrope and Lucide. Font and icon notices are under assets. The seven adapted 21st.dev modules are credited below.

| Module | Component | Author |
| --- | --- | --- |
| 25735 | Adaptive Notch Navigation Bar | arunachalam |
| 45931 | Dynamic Notch Activity Indicator | aloksivastava1025 |
| 55842 | AI Flywheel | limck2888 |
| 2127 | Agent Plan | isaiahbjork |
| 20123 | Tool Calls Section | heygaia |
| 26968 | Agent Trace | n1m4mz |
| 50438 | Gauge | xevrion |
