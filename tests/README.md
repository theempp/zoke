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
