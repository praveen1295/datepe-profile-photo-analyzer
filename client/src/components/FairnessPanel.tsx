import React, { useState } from "react";
import { ShieldCheck, ChevronDown, ChevronUp, Cpu } from "lucide-react";
import type { PhotoAnalysisReport } from "../types/analysis";

export const FairnessPanel: React.FC<{ report: PhotoAnalysisReport }> = ({ report }) => {
  const [open, setOpen] = useState(false);
  const tm = report.technicalMetrics;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-6 py-4 text-left"
      >
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <div>
            <div className="text-sm font-bold text-slate-900">
              Fairness Guardrails & Technical Audit ({report.engineMode})
            </div>
            <div className="text-xs text-slate-500">
              Click to inspect deterministic pixel metrics, rule overrides & fairness design
            </div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-slate-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-100 px-6 py-5 text-sm text-slate-600">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-emerald-50/70 p-3.5">
              <div className="font-semibold text-emerald-900">Presentation Only</div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                {report.fairness.principle}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3.5">
              <div className="font-semibold text-emerald-900">Skin-Tone-Neutral Lighting</div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                {report.fairness.skinToneNeutralExposure}
              </p>
            </div>
          </div>

          {report.calibrationNotes.length > 0 && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-900">
                <Cpu className="h-4 w-4" />
                Rule Engine Reconciliation Notes
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-indigo-800">
                {report.calibrationNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              Measured Pixel Telemetry
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-slate-400">Dimensions</div>
                <div className="font-semibold text-slate-800">
                  {tm.dimensions.width} × {tm.dimensions.height}px
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-slate-400">Sharpness (Laplacian)</div>
                <div className="font-semibold text-slate-800">{tm.laplacianVariance}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-slate-400">Dynamic Range</div>
                <div className="font-semibold text-slate-800">{tm.dynamicRange} / 255</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5">
                <div className="text-slate-400">Subject Separation</div>
                <div className="font-semibold text-slate-800">
                  {tm.subjectSeparationRatio}×
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
