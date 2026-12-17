import React from "react";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

interface ScoreGaugeProps {
  score: number;
  rounded: number;
  suitability: {
    status: "SUITABLE" | "USABLE_WITH_FIXES" | "NOT_SUITABLE";
    label: string;
    summary: string;
  };
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  rounded,
  suitability,
}) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, score / 10));
  const strokeDashoffset = circumference * (1 - progress);

  const colorMap = {
    SUITABLE: {
      stroke: "#10B981",
      badgeBg: "bg-emerald-50 border-emerald-200 text-emerald-800",
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
    },
    USABLE_WITH_FIXES: {
      stroke: "#F59E0B",
      badgeBg: "bg-amber-50 border-amber-200 text-amber-800",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
    },
    NOT_SUITABLE: {
      stroke: "#E11D48",
      badgeBg: "bg-rose-50 border-rose-200 text-rose-800",
      icon: <XCircle className="h-4 w-4 text-rose-600" />,
    },
  }[suitability.status];

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={colorMap.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl font-extrabold text-slate-900">
            {rounded}/10
          </span>
          <span className="text-xs font-medium text-slate-500">
            Exact: {score}
          </span>
        </div>
      </div>

      <div className="text-center sm:text-left">
        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${colorMap.badgeBg}`}
        >
          {colorMap.icon}
          {suitability.label}
        </div>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
          {suitability.summary}
        </p>
      </div>
    </div>
  );
};
