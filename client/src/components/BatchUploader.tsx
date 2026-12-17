import React from "react";
import { UploadCloud, X, Sparkles } from "lucide-react";

interface BatchUploaderProps {
  files: Array<File | null>;
  previews: Array<string | null>;
  onSelectSlot: (index: number, file: File | null) => void;
  onCompare: () => void;
  disabled?: boolean;
}

export const BatchUploader: React.FC<BatchUploaderProps> = ({
  files,
  previews,
  onSelectSlot,
  onCompare,
  disabled,
}) => {
  const readyCount = files.filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Upload 3 photos of yourself to rank by likeability
          </h3>
          <p className="text-sm text-slate-500">
            Each photo is rated separately out of 10 and ordered best-first. Treated as
            your photos as given—zero face recognition.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {readyCount}/3 uploaded
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="relative flex h-60 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-rose-200 bg-rose-50/25"
          >
            {previews[idx] ? (
              <>
                <img
                  src={previews[idx]!}
                  alt={`Photo ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2 top-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-xs font-semibold text-white">
                  Photo {idx + 1}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectSlot(idx, null)}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1 text-white hover:bg-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center p-4 text-center hover:bg-datepe-50/40">
                <UploadCloud className="mb-2 h-7 w-7 text-datepe-500" />
                <span className="text-sm font-semibold text-slate-800">
                  Photo {idx + 1}
                </span>
                <span className="mt-0.5 text-xs text-slate-500">Click to select</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    if (f && f.type.startsWith("image/")) onSelectSlot(idx, f);
                  }}
                />
              </label>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onCompare}
          disabled={disabled || readyCount < 3}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-datepe-500 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          Rate & Rank All 3 Photos
        </button>
      </div>
    </div>
  );
};
