const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const dir = "private/comparison/";
fs.mkdirSync(dir, { recursive: true });
const reports = {};
function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 2)
    process.exit(result.status || 1);
  return result.status;
}
if (run(["--test", "comparison/policy.test.cjs", "comparison/isolation.test.cjs"])) process.exit(1);
for (const [order, engines] of [
  ["first", ["javascript", "sdk"]],
  ["reverse", ["sdk", "javascript"]],
]) {
  for (const engine of engines) {
    const code = run(["comparison/replay.cjs", engine, order]);
    const report = JSON.parse(
      fs.readFileSync(dir + engine + "-" + order + ".json"),
    );
    assert.equal(code === 2, Boolean(report.blocked));
    if (order === "first") reports[engine] = report;
    else
      assert.deepEqual(report, reports[engine], engine + " diverged on replay");
  }
}
const { javascript: js, sdk } = reports;
assert.equal(js.digest, sdk.digest);
if (!sdk.blocked) {
  for (const id in js.cases)
    assert.deepEqual(js.cases[id], sdk.cases[id], "First divergence in " + id);
  assert.deepEqual(js.browser, sdk.browser);
}
const lines = (engine) =>
  fs
    .readFileSync("comparison/" + engine + ".cjs", "utf8")
    .split("\n")
    .filter((s) => s.trim() && !s.trim().startsWith("//")).length;
const rows = Object.entries(js.cases).map(
  ([id, item]) =>
    "| " +
    [id, item.expected, item.status, sdk.cases[id].status].join(" | ") +
    " |",
);
const result = sdk.blocked
  ? "Comparison incomplete. " +
    sdk.blocked +
    ". Keep the current workflow pending an SDK replay."
  : "Both executions agree. Compare maintenance effort before choosing.";
const quote = js.cases.J.events.find((e) => e.event === "comparison");
const race = js.cases.J.events.find((e) => e.event === "race");
const score =
  [
    "# Zoke offline comparison",
    result,
    "Shared input digest `" + js.digest + "`",
    [
      "| Case | Expected | JavaScript | SDK |",
      "|---|---|---|---|",
      ...rows,
    ].join("\n"),
    [
      `Case J chose ${quote.supplier} for ${quote.quantity} shirts at $${quote.totalCents / 100} including $${quote.shippingCents / 100} shipping.`,
      `After the leadership and recipient changes, simultaneous attempts returned ${race.statuses.join(" and ")}.`,
      `Dry-run ${race.kind} receipts after restart and retry: ${race.receipts}.`,
    ].join(" "),
    "Recovery used Zoke checkpoints. Native SDK resume was not exercised.",
    "JavaScript adapter has " +
      lines("javascript") +
      " nonblank, non-comment lines in one file. " +
      (sdk.blocked
        ? "SDK maintenance and diagnosis are unscored."
        : "SDK adapter has " + lines("sdk") + " such lines in one file."),
    "Node " +
      js.node +
      ", Playwright " +
      js.playwright +
      ", Chrome " +
      js.browser.chrome +
      (sdk.blocked
        ? ""
        : ", Agents SDK " +
          require("./node_modules/@openai/agents/package.json").version) +
      ". Both pass orders produced identical records for each available engine.",
    "The replay files contain expected and observed events, version conflicts, state fingerprints and receipt counts. A blocked entry means no run took place.",
    "[JavaScript evidence](javascript-first.json) · [SDK status](sdk-first.json) · [Reverse JavaScript](javascript-reverse.json) · [Reverse SDK](sdk-reverse.json)",
  ].join("\n\n") + "\n";
fs.writeFileSync(dir + "scorecard.md", score);
console.log(result);
if (sdk.blocked) process.exitCode = 2;
