import React from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import type { ImprovementItem } from "../types/analysis";

interface ImprovementPlanProps {
  currentScore: number;
  projectedScore: number;
  improvements: ImprovementItem[];
}

export const ImprovementPlan: React.FC<ImprovementPlanProps> = ({
  currentScore,
  projectedScore,
  improvements,
}) => {
  return (
    <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-white to-rose-50/40 p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-datepe-500" />
          <h3 className="text-base font-bold text-slate-900">
            How to Improve This Photo
          </h3>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-datepe-50 px-3 py-1 text-xs font-bold text-datepe-700">
          Potential: {currentScore}/10
          <ArrowUpRight className="h-3.5 w-3.5" />
          {projectedScore}/10
        </div>
      </div>

      <div className="space-y-3">
        {improvements.map((item, idx) => {
          const badgeColor =
            item.priority === "High"
              ? "bg-rose-100 text-rose-800"
              : item.priority === "Medium"
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-200 text-slate-700";

          return (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-rose-100/80 bg-white p-4"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-datepe-500 text-xs font-bold text-white">
                {idx + 1}
              </span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    {item.category}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeColor}`}>
                    {item.priority} Impact
                  </span>
                  <span className="text-xs font-medium text-emerald-700">
                    Est. lift: {item.estimatedGain}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{item.action}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
