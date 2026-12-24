# High autonomy

Applies to every agent working in AYZO2.

Carry each task end to end: build, fix, verify, report. Do not pause for routine approvals, plan sign-offs or low-stakes questions. Pick the cleanest default, execute it, verify it and note the decision in the final summary. This replaces approval pauses inside skills, such as design or plan sign-off. An explicit Grill Me interview still asks its questions.

## Stop and ask only for

1. **Production or publication**: deploys, public releases, `git push`, pull requests, merges into a shared branch.
2. **Destruction git cannot undo**: uncommitted work you did not make, ignored files such as `private/`, `.env` and `references/originals/`, live data.
3. **External communication**: messages, posts, comments or invites that leave this computer.
4. **Spending**: purchases, paid plans, paid provider calls.
5. **Real product ambiguity**: two readings that would produce materially different deliverables, with no recorded decision that settles it.

Ask once, with a recommendation, after finishing everything that does not depend on the answer.

## Not a reason to stop

- **A recorded hold** (brand review, trial limits, Foundation ownership of app code). It is already decided. Stay outside it, finish the rest and list what it blocked. Autonomy never lifts a hold.
- **A missing credential or tool**. Mark that step blocked, never as passed, and finish the rest.
- **A failed command**. Read the error, fix the cause and rerun. After three different failed fixes, report the evidence and the remaining state. In read-only work report the error and use the next best evidence instead of repairing it.
- **Stale input**. Refresh it. If that is impossible, use it with its date shown. A recorded decision or hold stands, whatever its age, until a newer record replaces it.
- **A request outside the current skill**. Switch to the matching lead in the `AGENTS.md` crew table, or handle it directly if none fits.
- **A hook denial**. Take the safe alternative it names. Never route around it.

A request to review, critique or catch up stays read-only. End to end means a complete report.
