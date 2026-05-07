# AI Log Analyzer

AI-powered log analysis system built with Node.js and local LLM integration via Ollama.

The project analyzes application logs, detects critical issues, and returns structured JSON responses containing:
- severity level
- detected issues
- possible causes
- suggested fixes
- recommended actions

---

## Features

- Log file upload API
- Local LLM-powered analysis (Ollama)
- Structured JSON responses
- Health check endpoint
- Modular backend architecture
- Azure-ready deployment structure

---

## Tech Stack

- Node.js
- Express
- Ollama
- Llama 3.1
- Multer
- Axios

---

## API Endpoints

### Health Check

GET `/health`

### Upload Log

POST `/upload-log`

### Analyze Log

POST `/analyze-log`

Accepts:
- multipart/form-data
- `.txt` log files

Returns:
- structured AI analysis

---

## Example Response

```json
{
  "severity": "high",
  "summary": "Database and user services are experiencing issues.",
  "issues": [
    {
      "type": "error",
      "message": "Database connection timeout",
      "possibleCause": "Network connectivity issue",
      "suggestedFix": "Check database service status"
    }
  ]
}
```

---

## Local Setup

```bash
npm install
npm run dev
```

Run Ollama locally:

```bash
ollama run llama3.1:8b
```

---

## Future Improvements

- Frontend dashboard
- Azure App Service deployment
- Azure Blob Storage integration
- Authentication
- Alert system
- Multi-provider LLM support