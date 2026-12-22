module.exports = async function javascript({ delegate, checkpoint, observe }) {
  if (checkpoint) {
    if (checkpoint !== "shipping") throw Error("Invalid pause");
    observe("resume");
  }
  observe("delegate");
  const result = delegate();
  if (!result.supplier) {
    observe("pause");
    return { text: result.text, checkpoint: "shipping" };
  }
  return result;
};
