const path = require("node:path");

if (!process.env.ELEVENLABS_API_KEY) {
  process.loadEnvFile(path.join(__dirname, ".env"));
}
if (!process.env.ELEVENLABS_API_KEY) {
  throw new Error("ELEVENLABS_API_KEY is required");
}

const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
module.exports = new ElevenLabsClient();
