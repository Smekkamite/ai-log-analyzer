const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildPrompt,
  parseOllamaResponse
} = require("../backend/services/ollamaProvider");

test("parseOllamaResponse parses structured analysis", () => {
  const analysis = parseOllamaResponse(JSON.stringify({
    severity: "high",
    summary: "Database connection failed.",
    issues: [],
    recommendedActions: ["Check database availability"]
  }));

  assert.equal(analysis.severity, "high");
  assert.equal(analysis.recommendedActions.length, 1);
});

test("parseOllamaResponse rejects non-JSON output", () => {
  assert.throws(
    () => parseOllamaResponse("analysis unavailable"),
    /valid JSON/
  );
});

test("buildPrompt includes the supplied log", () => {
  const prompt = buildPrompt("ERROR database timeout");

  assert.match(prompt, /ERROR database timeout/);
  assert.match(prompt, /return ONLY valid JSON/);
});
