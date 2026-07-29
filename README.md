# AI Log Analyzer

A local-first Node.js API that accepts application log files, sends their contents to an Ollama model, and returns structured diagnostic JSON.

The project demonstrates backend API design, file-upload handling, local LLM integration, structured output parsing, temporary-file cleanup, and failure-aware responses.

> Portfolio and educational project. Logs can contain sensitive data: review and sanitize them before processing.

## Architecture

```mermaid
flowchart LR
    A["Client"] -->|".txt upload"| B["Express API"]
    B --> C["Multer validation"]
    C --> D["Temporary file"]
    D --> E["Ollama provider"]
    E --> F["Local Llama model"]
    F --> G["JSON validation"]
    G --> H["Structured response"]
    D --> I["Automatic cleanup"]
```

## Features

- `.txt` log upload API
- 1 MB upload limit
- Local Ollama inference
- Strict JSON response parsing
- Configurable model and Ollama endpoint
- Automatic temporary-file deletion
- Health-check endpoint
- Built-in unit tests using `node:test`

## Tech stack

- Node.js 18+
- Express
- Multer
- Ollama
- Llama 3.1

## Quick start

### Requirements

- Node.js 18 or newer
- [Ollama](https://ollama.com/)
- The `llama3.1:8b` model, or another configured local model

### Installation

```bash
git clone https://github.com/Smekkamite/ai-log-analyzer.git
cd ai-log-analyzer
npm install
copy .env.example .env
ollama pull llama3.1:8b
npm start
```

The API starts at `http://localhost:3000`.

## Configuration

```text
PORT=3000
OLLAMA_URL=http://127.0.0.1:11434/api/generate
OLLAMA_MODEL=llama3.1:8b
```

## API

### Health check

```http
GET /health
```

### Read a log file

```http
POST /upload-log
Content-Type: multipart/form-data
Field: logfile
```

### Analyze a log file

```http
POST /analyze-log
Content-Type: multipart/form-data
Field: logfile
```

PowerShell example:

```powershell
curl.exe -F "logfile=@sample-log.txt" http://localhost:3000/analyze-log
```

Example response:

```json
{
  "filename": "sample-log.txt",
  "analysis": {
    "severity": "high",
    "summary": "Database connectivity is degraded.",
    "issues": [
      {
        "type": "error",
        "message": "Database connection timeout",
        "possibleCause": "Database or network unavailability",
        "suggestedFix": "Check database health and connection settings"
      }
    ],
    "recommendedActions": [
      "Verify database availability",
      "Inspect network and timeout configuration"
    ]
  }
}
```

## Testing

```bash
npm test
```

The current tests verify prompt construction and structured-response parsing without requiring a running Ollama instance.

## Project structure

```text
ai-log-analyzer/
├── backend/
│   ├── services/
│   │   └── ollamaProvider.js
│   └── server.js
├── test/
│   └── ollamaProvider.test.js
├── .env.example
├── .gitignore
├── LICENSE
├── package.json
├── sample-log.txt
└── README.md
```

## Limitations

- Analysis quality depends on the selected model.
- The project does not redact sensitive log fields automatically.
- There is no authentication or rate limiting.
- It is designed for local evaluation, not unattended public deployment.
- LLM output is validated as JSON but not yet against a complete JSON Schema.

## Roadmap

- Add JSON Schema validation
- Add deterministic pre-analysis metrics
- Add redaction for common secrets and personal data
- Add integration tests with a mocked Ollama endpoint
- Add an optional frontend dashboard

## License

MIT
