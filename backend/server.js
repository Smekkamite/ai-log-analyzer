const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const { analyzeLogWithOllama } = require("./services/ollamaProvider");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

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

app.post("/upload-log", upload.single("logfile"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const fileContent = fs.readFileSync(req.file.path, "utf8");

    fs.unlinkSync(req.file.path);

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

    const fileContent = fs.readFileSync(req.file.path, "utf8");

    fs.unlinkSync(req.file.path);

    const analysis = await analyzeLogWithOllama(fileContent);

    res.json({
      filename: req.file.originalname,
      analysis
    });

  } catch (error) {
    res.status(500).json({
      error: "Analysis failed",
      details: error.message
    });
  }
});
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});