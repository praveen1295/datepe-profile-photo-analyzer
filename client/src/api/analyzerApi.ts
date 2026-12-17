import type { PhotoAnalysisReport, BatchComparisonReport } from "../types/analysis";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export async function analyzeSinglePhoto(file: File): Promise<PhotoAnalysisReport> {
  const formData = new FormData();
  formData.append("photo", file);

  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to analyze photo.");
  }
  return data;
}

export async function analyzeThreePhotos(files: File[]): Promise<BatchComparisonReport> {
  const formData = new FormData();
  files.forEach((f) => formData.append("photos", f));

  const res = await fetch(`${API_BASE}/api/analyze-batch`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to compare photos.");
  }
  return data;
}