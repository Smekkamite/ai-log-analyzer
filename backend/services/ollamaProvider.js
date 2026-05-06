const axios = require("axios");

async function analyzeLogWithOllama(logContent) {
  try {
    const prompt = `
You are a senior DevOps engineer.

Analyze the following application log and return ONLY valid JSON.

JSON schema:
{
  "severity": "low | medium | high | critical",
  "summary": "short summary",
  "issues": [
    {
      "type": "error | warning | info",
      "message": "what happened",
      "possibleCause": "likely cause",
      "suggestedFix": "recommended fix"
    }
  ],
  "recommendedActions": [
    "action 1",
    "action 2"
  ]
}

Do not include markdown.
Do not include explanations outside JSON.

LOG:
${logContent}
`;

    const response = await axios.post("http://127.0.0.1:11434/api/generate", {
      model: "llama3.1:8b",
      prompt,
      stream: false
    });

    const raw = response.data.response.trim();

try {
  return JSON.parse(raw);
} catch {
  return {
    severity: "unknown",
    summary: "The LLM returned a non-JSON response.",
    rawResponse: raw
  };
}

  } catch (error) {
    console.error("Ollama error:", error.message);

    return "Failed to analyze log with Ollama.";
  }
}

module.exports = {
  analyzeLogWithOllama
};