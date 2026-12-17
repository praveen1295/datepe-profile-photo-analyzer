import React, { useState } from "react";
import { Header } from "./components/Header";
import { PhotoUploader } from "./components/PhotoUploader";
import { BatchUploader } from "./components/BatchUploader";
import { AnalysisLoader } from "./components/AnalysisLoader";
import { SingleReportView } from "./components/SingleReportView";
import { BatchReportView } from "./components/BatchReportView";
import { analyzeSinglePhoto, analyzeThreePhotos } from "./api/analyzerApi";
import type { PhotoAnalysisReport, BatchComparisonReport } from "./types/analysis";

export default function App() {
  const [mode, setMode] = useState<"single" | "batch">("single");

  // Single photo state
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [singlePreview, setSinglePreview] = useState<string | null>(null);
  const [singleReport, setSingleReport] = useState<PhotoAnalysisReport | null>(null);

  // Bonus 3-photo state
  const [batchFiles, setBatchFiles] = useState<Array<File | null>>([null, null, null]);
  const [batchPreviews, setBatchPreviews] = useState<Array<string | null>>([null, null, null]);
  const [batchReport, setBatchReport] = useState<BatchComparisonReport | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectSingle = (file: File | null) => {
    setError(null);
    setSingleReport(null);
    setSingleFile(file);
    setSinglePreview(file ? URL.createObjectURL(file) : null);
  };

  const handleAnalyzeSingle = async () => {
    if (!singleFile) return;
    setLoading(true);
    setError(null);
    try {
      const report = await analyzeSinglePhoto(singleFile);
      setSingleReport(report);
    } catch (err: any) {
      setError(err.message || "Something went wrong during analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBatchSlot = (idx: number, file: File | null) => {
    setError(null);
    setBatchReport(null);
    const nextFiles = [...batchFiles];
    const nextPreviews = [...batchPreviews];
    nextFiles[idx] = file;
    nextPreviews[idx] = file ? URL.createObjectURL(file) : null;
    setBatchFiles(nextFiles);
    setBatchPreviews(nextPreviews);
  };

  const handleCompareBatch = async () => {
    const valid = batchFiles.filter((f): f is File => Boolean(f));
    if (valid.length !== 3) return;
    setLoading(true);
    setError(null);
    try {
      const report = await analyzeThreePhotos(valid);
      setBatchReport(report);
    } catch (err: any) {
      setError(err.message || "Failed to compare photos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9FA]">
      <Header
        mode={mode}
        onModeChange={(next) => {
          setMode(next);
          setError(null);
        }}
      />

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Hero Intro */}
        {!singleReport && !batchReport && (
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Make your first impression count on{" "}
              <span className="text-datepe-600">DatePe</span>
            </h1>
            <p className="mx-auto mt-2.5 max-w-2xl text-sm text-slate-600 sm:text-base">
              Get an honest, fair suitability verdict, a clear rating out of 10,
              specific reasons behind your score, and concrete steps to improve
              your photo.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <AnalysisLoader isBatch={mode === "batch"} />
        ) : mode === "single" ? (
          singleReport ? (
            <SingleReportView
              report={singleReport}
              previewUrl={singlePreview}
              onReset={() => handleSelectSingle(null)}
            />
          ) : (
            <PhotoUploader
              file={singleFile}
              previewUrl={singlePreview}
              onSelect={handleSelectSingle}
              onAnalyze={handleAnalyzeSingle}
              disabled={loading}
            />
          )
        ) : batchReport ? (
          <BatchReportView
            comparison={batchReport}
            previews={batchPreviews}
            onReset={() => {
              setBatchFiles([null, null, null]);
              setBatchPreviews([null, null, null]);
              setBatchReport(null);
            }}
          />
        ) : (
          <BatchUploader
            files={batchFiles}
            previews={batchPreviews}
            onSelectSlot={handleSelectBatchSlot}
            onCompare={handleCompareBatch}
            disabled={loading}
          />
        )}
      </main>
    </div>
  );
}
