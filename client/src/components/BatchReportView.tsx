import React, { useState } from "react";
import { Trophy, Printer, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import type { BatchComparisonReport } from "../types/analysis";
import { SignalBreakdown } from "./SignalBreakdown";
import { ImprovementPlan } from "./ImprovementPlan";

interface BatchReportViewProps {
  comparison: BatchComparisonReport;
  previews: Array<string | null>;
  onReset: () => void;
}

export const BatchReportView: React.FC<BatchReportViewProps> = ({
  comparison,
  previews,
  onReset,
}) => {
  const [expandedRank, setExpandedRank] = useState<number | null>(1);

  return (
    <div className="space-y-6">
      {/* Ranking Summary */}
      <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-datepe-600">
                Bonus 3-Photo Ranking
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                Ordered Most Likeable First
              </h2>
            </div>
          </div>

          <div className="flex gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print / Save Report
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Compare 3 New Photos
            </button>
          </div>
        </div>

        <p className="rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
          {comparison.overallSummary}
        </p>
        <p className="mt-2 text-xs text-emerald-700">{comparison.fairnessNote}</p>
      </div>

      {/* Ranked Cards */}
      <div className="space-y-4">
        {comparison.rankedPhotos.map((item) => {
          const thumb = previews[item.originalIndex - 1];
          const isExpanded = expandedRank === item.rank;
          const rankColors =
            item.rank === 1
              ? "border-emerald-300 bg-emerald-50/30"
              : item.rank === 2
              ? "border-slate-200 bg-white"
              : "border-slate-200 bg-white";

          return (
            <div
              key={item.originalIndex}
              className={`overflow-hidden rounded-2xl border shadow-sm ${rankColors}`}
            >
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                <div className="relative h-36 w-28 shrink-0 self-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:self-auto">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={item.fileName}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-xs font-bold text-white">
                    #{item.rank}
                  </span>
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-datepe-100 px-2.5 py-0.5 text-xs font-bold text-datepe-700">
                      {item.badge}
                    </span>
                    <span className="text-xs text-slate-500">
                      Original Slot #{item.originalIndex} • {item.fileName}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-baseline gap-3">
                    <span className="text-2xl font-extrabold text-slate-900">
                      {item.rating.label}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      (Exact: {item.rating.score}) • {item.suitability.label}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-slate-700">{item.comparisonNote}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.whyThisRating}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedRank(isExpanded ? null : item.rank)}
                  className="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:self-center no-print"
                >
                  {isExpanded ? "Hide Details" : "Details & Tips"}
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              {isExpanded && (
                <div className="space-y-4 border-t border-slate-100 bg-slate-50/50 p-5">
                  <SignalBreakdown signals={item.signals} />
                  <ImprovementPlan
                    currentScore={item.rating.score}
                    projectedScore={item.rating.projectedAfterFixes}
                    improvements={item.improvements}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
