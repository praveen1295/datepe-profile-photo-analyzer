import React, { useEffect, useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";

const STEPS = [
  "Inspecting resolution, aspect ratio & sharpness (Laplacian CV)...",
  "Checking skin-tone-neutral exposure & background separation...",
  "Evaluating framing, visibility, authenticity & safety rules...",
  "Computing calibrated likeability rating & improvement plan...",
];

export const AnalysisLoader: React.FC<{ isBatch?: boolean }> = ({ isBatch }) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s < STEPS.length - 1 ? s + 1 : s));
    }, 650);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="rounded-2xl border border-rose-100 bg-white p-8 shadow-sm">
      <div className="mx-auto max-w-md">
        <div className="mb-5 flex items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-datepe-500" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {isBatch ? "Analyzing & ranking your 3 photos..." : "Analyzing your profile photo..."}
            </h3>
            <p className="text-xs text-slate-500">
              Running deterministic pixel checks + rule reconciliation
            </p>
          </div>
        </div>

        <ul className="space-y-2.5">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <li
                key={label}
                className={`flex items-center gap-2.5 text-sm ${
                  done
                    ? "text-emerald-700"
                    : active
                    ? "font-medium text-slate-900"
                    : "text-slate-400"
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      active ? "animate-pulse bg-datepe-500" : "bg-slate-300"
                    }`}
                  />
                )}
                {label}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
