import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { extractImageMetrics } from "./services/imageMetrics.js";
import { analyzeWithVisionAI } from "./services/aiVision.js";
import { evaluateProfilePhoto } from "./services/ruleEngine.js";
import { rankThreePhotos } from "./services/batchRanker.js";
import { SCORING_WEIGHTS, FAIRNESS_STATEMENT } from "./config/scoringConfig.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-memory upload (no database or disk persistence needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per photo
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (JPG, PNG, WEBP) are allowed."));
    }
  },
});

app.get("/api/health", (_req, res) => {
  const hasAIKey = Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  );
  res.json({
    status: "ok",
    service: "DatePe Profile Photo Analyzer API",
    mode: hasAIKey ? "Hybrid CV + Vision AI" : "Local Deterministic CV Engine",
    weights: SCORING_WEIGHTS,
    fairness: FAIRNESS_STATEMENT,
  });
});

// Core Task: Analyze 1 single profile photo
app.post("/api/analyze", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a profile photo." });
    }

    const [metrics, aiResult] = await Promise.all([
      extractImageMetrics(req.file.buffer),
      analyzeWithVisionAI(req.file.buffer, req.file.mimetype),
    ]);

    const report = evaluateProfilePhoto({
      metrics,
      aiResult,
      fileName: req.file.originalname,
    });

    res.json(report);
  } catch (err) {
    console.error("[/api/analyze] Error:", err);
    res.status(500).json({ error: err.message || "Failed to analyze photo." });
  }
});

// Bonus Task: Analyze & rank 3 photos of the same user (no face recognition)
app.post("/api/analyze-batch", upload.array("photos", 3), async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length !== 3) {
      return res
        .status(400)
        .json({ error: "Please upload exactly 3 photos for comparison." });
    }

    const reports = await Promise.all(
      files.map(async (file) => {
        const [metrics, aiResult] = await Promise.all([
          extractImageMetrics(file.buffer),
          analyzeWithVisionAI(file.buffer, file.mimetype),
        ]);
        return evaluateProfilePhoto({
          metrics,
          aiResult,
          fileName: file.originalname,
        });
      })
    );

    const comparison = rankThreePhotos(reports);
    res.json(comparison);
  } catch (err) {
    console.error("[/api/analyze-batch] Error:", err);
    res.status(500).json({ error: err.message || "Failed to analyze photos." });
  }
});

// Multer & general error handler
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "Upload error." });
});

app.listen(PORT, () => {
  console.log(`DatePe Profile Photo Analyzer API running at http://localhost:${PORT}`);
});
