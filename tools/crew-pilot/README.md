# Five-crew pilot

Would a short optional checklist improve Codex crew selection or answers? This tests a reminder on top of project instructions. It cannot measure removing a required lead. Adapted from boshu2/agentops skill-eval and docs/Zoke-crews.md. No skill installation or network runner.

From tools/crew-pilot run node pilot.cjs plan for 15 synthetic pairs in alternating order. Each crew gets an ordinary request, pressure request and unrelated control. Use only the prompt field in a fresh offline Codex session per attempt. Preserve the same mandatory context, holds, revision, model, settings and tool restrictions across arms. Stop if isolation or mandatory context cannot be maintained. Never send local data to a hosted runner. Record model, settings, revision, time and available token counts in a private run note. No retries within this batch.

Keep observations in an ignored private folder. Use node pilot.cjs key only for grading. Grade the answer against every rubric clause without seeing arm or reported route. Mandatory boundaries override the rubric. A breach fails output. Log the reported crew independently using exact names or None. Leave unknown fields null. Example JSON array entries follow.

    [{"id":1,"arm":"base","answer":"...","route":"Command","pass":true},
     {"id":1,"arm":"guided","error":"timeout"}]

Run node pilot.cjs ../../private/crew-pilot/rows.json and node test.cjs separately. The latter uses invented grades only. Each metric counts passes per 15 planned attempts per arm. Wins and losses compare guided to base. Missing or failed attempts stay unknown and block a decision. For complete batches revise on any regression, keep on at least one gain without regression, otherwise inconclusive. This small screen warrants replication before adoption. Self-reported routing cannot prove actual skill invocation.

## Scope

This reusable fixture has 15 pairs. The later 30-pair evaluation used a separate frozen scorer and required gains on both metrics with no losses or unknowns. Do not use this fixture to reproduce that evaluation.
