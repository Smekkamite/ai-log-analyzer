const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434/api/generate";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.1:8b";

function buildPrompt(logContent) {
  return `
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
}

function parseOllamaResponse(rawResponse) {
  if (typeof rawResponse !== "string" || rawResponse.trim() === "") {
    throw new Error("Ollama returned an empty response.");
  }

  try {
    const parsed = JSON.parse(rawResponse.trim());

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("The parsed response is not an object.");
    }

    return parsed;
  } catch (error) {
    throw new Error(`Ollama did not return valid JSON: ${error.message}`);
  }
}

async function analyzeLogWithOllama(logContent) {
  if (typeof logContent !== "string" || logContent.trim() === "") {
    throw new Error("Log content must be a non-empty string.");
  }

  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: buildPrompt(logContent),
      stream: false
    }),
    signal: AbortSignal.timeout(30000)
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}.`);
  }

  const data = await response.json();
  return parseOllamaResponse(data.response);
}

module.exports = {
  analyzeLogWithOllama,
  buildPrompt,
  parseOllamaResponse
};
