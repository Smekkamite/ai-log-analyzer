const axios = require("axios");

async function analyzeLogWithOllama(logContent) {
  try {
    const prompt = `
You are a senior DevOps engineer.

Analyze this application log.

Identify:
- critical errors
- warnings
- possible causes
- suggested fixes

Return a concise technical analysis.

LOG:
${logContent}
`;

    const response = await axios.post("http://127.0.0.1:11434/api/generate", {
      model: "llama3.1:8b",
      prompt,
      stream: false
    });

    return response.data.response;

  } catch (error) {
    console.error("Ollama error:", error.message);

    return "Failed to analyze log with Ollama.";
  }
}

module.exports = {
  analyzeLogWithOllama
};