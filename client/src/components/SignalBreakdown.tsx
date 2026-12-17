import React from "react";
import type { SignalItem } from "../types/analysis";

interface SignalBreakdownProps {
  signals: Record<string, SignalItem>;
}

export const SignalBreakdown: React.FC<SignalBreakdownProps> = ({ signals }) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">
          Weighted Signal Breakdown
        </h3>
        <span className="text-xs text-slate-500">Weights sum to 100%</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Object.entries(signals).map(([key, item]) => {
          const pct = Math.min(100, Math.max(0, item.score * 10));
          const barColor =
            item.score >= 7.5
              ? "bg-emerald-500"
              : item.score >= 5.5
              ? "bg-amber-500"
              : "bg-rose-500";

          return (
            <div
              key={key}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-slate-800">
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Weight: {Math.round(item.weight * 100)}% • {item.source}
                  </div>
                </div>
                <span className="text-sm font-bold text-slate-900">
                  {item.score}/10
                </span>
              </div>

              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
