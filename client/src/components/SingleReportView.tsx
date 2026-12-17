import React from "react";
import { Check, AlertCircle, Printer, RotateCcw } from "lucide-react";
import type { PhotoAnalysisReport } from "../types/analysis";
import { ScoreGauge } from "./ScoreGauge";
import { SignalBreakdown } from "./SignalBreakdown";
import { ImprovementPlan } from "./ImprovementPlan";
import { FairnessPanel } from "./FairnessPanel";

interface SingleReportViewProps {
  report: PhotoAnalysisReport;
  previewUrl: string | null;
  onReset: () => void;
}

export const SingleReportView: React.FC<SingleReportViewProps> = ({
  report,
  previewUrl,
  onReset,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Verdict & Score Card */}
      <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-datepe-600">
              DatePe Analysis Report
            </span>
            <h2 className="text-xl font-bold text-slate-900">
              Profile Photo Verdict & Likeability
            </h2>
          </div>
          <div className="flex gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print / Save Sample Report
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Test Another
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          {previewUrl && (
            <div className="h-48 w-40 shrink-0 self-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm md:self-auto">
              <img
                src={previewUrl}
                alt="Analyzed photo"
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="flex-1">
            <ScoreGauge
              score={report.rating.score}
              rounded={report.rating.rounded}
              suitability={report.suitability}
            />
          </div>
        </div>

        {/* Why This Rating */}
        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
            Why It Got {report.rating.label}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">
            {report.whyThisRating}
          </p>
        </div>

        {/* Applied Hard Rules / Penalties */}
        {report.appliedPenalties.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-rose-800">
              Rule Caps & Flags Applied
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-rose-900">
              {report.appliedPenalties.map((p, idx) => (
                <li key={idx}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Strengths & Weaknesses */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
            <h4 className="mb-2 text-sm font-bold text-emerald-900">
              What Works Well
            </h4>
            <ul className="space-y-2 text-sm text-emerald-950">
              {report.strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
            <h4 className="mb-2 text-sm font-bold text-amber-900">
              What Holds It Back
            </h4>
            <ul className="space-y-2 text-sm text-amber-950">
              {report.weaknesses.length > 0 ? (
                report.weaknesses.map((w, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{w}</span>
                  </li>
                ))
              ) : (
                <li className="text-amber-800">
                  No major weaknesses detected—strong all-around profile photo.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Actionable Improvement Plan */}
      <ImprovementPlan
        currentScore={report.rating.score}
        projectedScore={report.rating.projectedAfterFixes}
        improvements={report.improvements}
      />

      {/* Signal Breakdown */}
      <SignalBreakdown signals={report.signals} />

      {/* Fairness & Telemetry */}
      <FairnessPanel report={report} />
    </div>
  );
};
