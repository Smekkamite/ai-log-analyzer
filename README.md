# AI Log Analyzer

Local log analysis app powered by Node.js, Express, and Ollama.

> Portfolio and educational project. Run locally; do not expose the service to untrusted networks. AI-generated diagnoses are hypotheses, not verified root causes.

Upload a `.log` or `.txt` file to receive a structured diagnosis with severity, summary, detected issues, possible causes, suggested fixes, and recommended actions.

## Run locally

Requires Node.js, npm, Ollama, and an installed model.

```bash
npm install
ollama pull llama3.1:8b
npm start
```

Ensure the Ollama service is running before analyzing a log. On Windows, the Ollama desktop app may already be running it.

Open **http://127.0.0.1:3000/app/** in your browser. The dashboard and API are served from the same local Express process. For development, use `npm run dev`.

### Configuration

- `OLLAMA_MODEL`: model name, default `llama3.1:8b`. For example, you can choose an installed `qwen3.5:4b`.
- `OLLAMA_URL`: full Ollama generation endpoint, default `http://127.0.0.1:11434/api/generate`.
- `HOST`: Express binding address, default `127.0.0.1` (local machine only).
- `PORT`: Express port, default `3000`.
- `OLLAMA_TIMEOUT_MS`: provider timeout in milliseconds, default `120000` (accepted range 1000–300000). The dashboard allows an extra 15 seconds. Timeouts return HTTP 504; other provider failures return HTTP 503.
- `OLLAMA_THINK`: optional `true` or `false` for thinking-capable models. Defaults to disabled for Qwen3-family models; omitted for other models unless explicitly configured.

In PowerShell, for example, set `$env:OLLAMA_MODEL = "qwen3.5:4b"` before `npm start`.

## Uploads and API

Both upload endpoints accept `multipart/form-data` with a file field named `logfile`, limited to **1 MiB** and to **.log / .txt** filenames. Files are processed in memory; the app does not save upload copies on disk.

- `GET /health`: API process health (does not check Ollama connectivity).
- `POST /upload-log`: returns filename, size, and raw log content.
- `POST /analyze-log`: sends sanitized log text to the configured Ollama endpoint and returns the analysis.

Example `/analyze-log` response:

```json
{
  "filename": "example.log",
  "analysis": {
    "severity": "high",
    "summary": "Database requests are timing out.",
    "issues": [
      {
        "type": "error",
        "message": "Database connection timeout",
        "possibleCause": "Network or database availability issue",
        "suggestedFix": "Check connectivity and database service health"
      }
    ],
    "recommendedActions": ["Check the database service", "Inspect recent network errors"]
  }
}
```

Ollama is given only the most recent 24,000 characters of long logs. Common `password=...` and `Authorization: Bearer ...` secrets are redacted before sending; this is a best-effort filter, so avoid uploading logs that contain other sensitive information.

## Tests

```bash
npm test
```

The Node test suite covers upload validation, response handling, Ollama JSON validation, timeouts, and basic credential redaction. The provider requests schema-constrained JSON from Ollama and independently validates the response. Use an Ollama version supporting structured outputs.

## Possible next steps

- More comprehensive secret redaction and log-format support
- Local end-to-end tests with a real Ollama model
- Authentication and hardening before any network deployment
- Azure deployment and storage integrations

## Architecture

```mermaid
flowchart LR
    UI[Browser dashboard] --> API[Express API]
    API --> V[In-memory upload validation]
    V --> R[Bounded log and best-effort redaction]
    R --> O[Ollama structured generation]
    O --> S[Independent schema validation]
    S --> UI
```

## License

MIT.
