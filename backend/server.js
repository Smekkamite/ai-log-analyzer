const express = require("express");
const multer = require("multer");
const path = require("path");
const { analyzeLogWithOllama, getTimeoutMs } = require("./services/ollamaProvider");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const MAX_LOG_BYTES = 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".log", ".txt"]);

app.use(express.json({ limit: "32kb" }));
app.use("/app", express.static(path.join(__dirname, "..", "frontend")));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_LOG_BYTES, files: 1 },
  fileFilter(req, file, callback) {
    if (!ALLOWED_EXTENSIONS.has(path.extname(file.originalname).toLowerCase())) {
      const error = new Error("Unsupported file type");
      error.code = "UNSUPPORTED_FILE_TYPE";
      callback(error);
      return;
    }
    callback(null, true);
  }
}).single("logfile");

function requireLog(req, res, next) {
  upload(req, res, error => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "Log file exceeds 1 MB limit" });
      }
      if (error.code === "UNSUPPORTED_FILE_TYPE") {
        return res.status(415).json({ error: "Only .log and .txt files are supported" });
      }
      return res.status(400).json({ error: "Invalid file upload" });
    }

    if (!req.file || !Buffer.isBuffer(req.file.buffer)) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const content = req.file.buffer.toString("utf8");
    if (!content.trim() || content.includes("\u0000") || content.includes("\ufffd")) {
      return res.status(400).json({ error: "Log must contain non-empty UTF-8 text" });
    }

    req.logContent = content;
    next();
  });
}

app.get("/", (req, res) => {
  res.json({ message: "AI Log Analyzer API is running", status: "ok", dashboard: "/app/" });
});

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "ai-log-analyzer-api",
    analysisTimeoutMs: getTimeoutMs(),
    timestamp: new Date().toISOString()
  });
});

app.post("/upload-log", requireLog, (req, res) => {
  res.json({
    filename: req.file.originalname,
    size: req.file.size,
    content: req.logContent
  });
});

app.post("/analyze-log", requireLog, async (req, res) => {
  try {
    const analysis = await analyzeLogWithOllama(req.logContent);
    return res.json({ filename: req.file.originalname, analysis });
  } catch (error) {
    if (error.code === "OLLAMA_TIMEOUT") {
      return res.status(504).json({ error: "Ollama analysis timed out. Try a smaller log or increase OLLAMA_TIMEOUT_MS." });
    }
    if (error.code === "OLLAMA_UNAVAILABLE") {
      return res.status(503).json({ error: "Local Ollama service is unavailable" });
    }
    return res.status(502).json({ error: "Ollama returned an invalid analysis" });
  }
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`AI Log Analyzer running on http://${HOST}:${PORT}`);
  });
}

module.exports = app;
