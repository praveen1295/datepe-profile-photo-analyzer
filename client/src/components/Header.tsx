import React from "react";
import { Heart, Sparkles, ShieldCheck, Images, Image } from "lucide-react";

interface HeaderProps {
  mode: "single" | "batch";
  onModeChange: (mode: "single" | "batch") => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, onModeChange }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-rose-100 bg-white/90 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-datepe-500 to-rose-600 text-white shadow-sm">
            <Heart className="h-5 w-5 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-slate-900">
                DatePe
              </span>
              <span className="rounded-full bg-datepe-50 px-2 py-0.5 text-xs font-semibold text-datepe-600">
                Photo Analyzer
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Fair, explainable first-impression feedback
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onModeChange("single")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              mode === "single"
                ? "bg-white text-datepe-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Image className="h-4 w-4" />
            Single Photo
          </button>
          <button
            type="button"
            onClick={() => onModeChange("batch")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              mode === "batch"
                ? "bg-white text-datepe-600 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Images className="h-4 w-4" />
            Compare 3 Photos
            {/* <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
              New
            </span> */}
          </button>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 md:flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          No Face Recognition • Fairness Checked
        </div>
      </div>
    </header>
  );
};
