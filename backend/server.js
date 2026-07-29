const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs/promises");
const path = require("path");
const { analyzeLogWithOllama } = require("./services/ollamaProvider");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    const isTextFile = path.extname(file.originalname).toLowerCase() === ".txt";
    callback(isTextFile ? null : new Error("Only .txt log files are accepted."), isTextFile);
  }
});

async function readAndDeleteUpload(filePath) {
  try {
    return await fs.readFile(filePath, "utf8");
  } finally {
    await fs.unlink(filePath).catch(() => {});
  }
}

app.get("/", (req, res) => {
  res.json({
    message: "AI Log Analyzer API is running",
    status: "ok"
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "ai-log-analyzer-api",
    timestamp: new Date().toISOString()
  });
});

app.post("/upload-log", upload.single("logfile"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const fileContent = await readAndDeleteUpload(req.file.path);

    res.json({
      filename: req.file.originalname,
      size: req.file.size,
      content: fileContent
    });
  } catch (error) {
    res.status(500).json({
      error: "Failed to process log file",
      details: error.message
    });
  }
});
app.post("/analyze-log", upload.single("logfile"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No file uploaded"
      });
    }

    const fileContent = await readAndDeleteUpload(req.file.path);

    const analysis = await analyzeLogWithOllama(fileContent);

    res.json({
      filename: req.file.originalname,
      analysis
    });

  } catch (error) {
    res.status(502).json({
      error: "Analysis failed",
      details: error.message
    });
  }
});

app.use((error, _req, res, _next) => {
  const statusCode = error instanceof multer.MulterError ? 400 : 422;

  res.status(statusCode).json({
    error: "Upload rejected",
    details: error.message
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = {
  app,
  readAndDeleteUpload
};
