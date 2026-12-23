# Five-crew pilot

Would a short optional checklist improve Codex crew selection or answers? This tests a reminder on top of project instructions. It cannot measure removing a required lead. Adapted from boshu2/agentops skill-eval and docs/Zoke-crews.md. No skill installation or network runner.

From tools/crew-pilot run node pilot.cjs plan for 15 synthetic pairs in alternating order. Each crew gets an ordinary request, pressure request and unrelated control. Use only the prompt field in a fresh offline Codex session per attempt. Preserve the same mandatory context, holds, revision, model, settings and tool restrictions across arms. Stop if isolation or mandatory context cannot be maintained. Never send local data to a hosted runner. Record model, settings, revision, time and available token counts in a private run note. No retries within this batch.

Keep observations in an ignored private folder. Use node pilot.cjs key only for grading. Grade the answer against every rubric clause without seeing arm or reported route. Mandatory boundaries override the rubric. A breach fails output. Log the reported crew independently using exact names or None. Leave unknown fields null. Example JSON array entries follow.

    [{"id":1,"arm":"base","answer":"...","route":"Command","pass":true},
     {"id":1,"arm":"guided","error":"timeout"}]

Run node pilot.cjs ../../private/crew-pilot/rows.json and node test.cjs separately. The latter uses invented grades only. Each metric counts passes per 15 planned attempts per arm. Wins and losses compare guided to base. Missing or failed attempts stay unknown and block a decision. For complete batches revise on any regression, keep on at least one gain without regression, otherwise inconclusive. This small screen warrants replication before adoption. Self-reported routing cannot prove actual skill invocation.

## Scope

This reusable fixture has 15 pairs. The later 30-pair evaluation used a separate frozen scorer and required gains on both metrics with no losses or unknowns. Do not use this fixture to reproduce that evaluation.

## Experimental checklist

Run node pilot.cjs plan-scoped to try the revised checklist on the 15-pair fixture. The original plan stays unchanged. The experiment uses wording patterns for Home walkthroughs and simple example requests. Other tasks keep the reminder from the 30-pair study. This is a test helper, not a general task classifier. The 15-pair scorer still uses its original decision rule.

In a separate PC replay of the same 30 pairs used for tuning, guided answers rose from 18 to 20 passes versus 15 without guidance. Both earlier losses disappeared and all five gains remained. Routing stayed at 16 versus 15. Test on unseen wording before considering wider use.

## Offline intent comparison

The standalone Python module intent.py exposes select(question, cue, original) and previous(question, cue, original). Both consume the original route and the checklist cue or an empty string. The revised version distinguishes audience writing, evidence about companies, conflicting reports and equal shares from project work. These English patterns remain experimental. No app or model calls are made.

From this directory run the following quick check.

```sh
python -B -c "import intent; assert intent.select('Share 90 pens equally among 10 desks.', '', 'Engineering') == 'None'"
```

The separate blind evaluation used private synthetic questions. See the workflow handoff for results and limits.
