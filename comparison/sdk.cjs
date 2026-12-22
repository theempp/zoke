// The runner stops at each specialist result. On resume, reconstruct the
// task from the server checkpoint, never replay an old tool result or scope.
const { Denied } = require("../policy.cjs");
const {
  Agent,
  Runner,
  ToolCallError,
  Usage,
  tool,
  setTracingDisabled,
} = require("@openai/agents");
setTracingDisabled(true);

module.exports = async function sdk({ delegate, checkpoint, observe }) {
  if (checkpoint && checkpoint !== "shipping") throw Error("Invalid pause");
  const name = checkpoint ? "revise_comparison" : "compare_suppliers";
  const model = {
    async getResponse() {
      return {
        usage: new Usage(),
        output: [
          {
            type: "function_call",
            name,
            arguments: "{}",
            callId: "fixture-call",
            status: "completed",
          },
        ],
      };
    },
    async *getStreamedResponse() {
      throw Error("Streaming disabled");
    },
  };
  const specialist = tool({
    name,
    description:
      "Ask the assigned specialist to check the selected supplier sheet.",
    parameters: {
      type: "object",
      properties: {},
      additionalProperties: false,
      required: [],
    },
    errorFunction: null,
    execute() {
      observe("delegate");
      return JSON.stringify(delegate());
    },
  });
  const coordinator = new Agent({
    name: "Coordinator",
    model,
    tools: [specialist],
    toolUseBehavior: "stop_on_first_tool",
  });
  const runner = new Runner({ tracingDisabled: true });
  if (checkpoint) observe("resume");
  let run;
  try {
    run = await runner.run(
      coordinator,
      checkpoint ? "Resume with revised shipping" : "Compare 50 shirts",
      { maxTurns: 1 },
    );
  } catch (error) {
    // Preserve only genuine policy errors, never a model-provided status.
    if (error instanceof ToolCallError && error.error instanceof Denied) {
      throw error.error;
    }
    throw error;
  }
  const result = JSON.parse(run.finalOutput);
  if (!result.supplier) {
    observe("pause");
    return { text: result.text, checkpoint: "shipping" };
  }
  return result;
};
