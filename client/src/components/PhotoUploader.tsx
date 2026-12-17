import React, { useRef, useState } from "react";
import { UploadCloud, X, Sparkles } from "lucide-react";

interface PhotoUploaderProps {
  file: File | null;
  previewUrl: string | null;
  onSelect: (file: File | null) => void;
  onAnalyze: () => void;
  disabled?: boolean;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  file,
  previewUrl,
  onSelect,
  onAnalyze,
  disabled,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (list: FileList | null) => {
    if (!list || !list[0]) return;
    if (!list[0].type.startsWith("image/")) return;
    onSelect(list[0]);
  };

  return (
    <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition ${
            dragging
              ? "border-datepe-500 bg-datepe-50/70"
              : "border-rose-200 bg-rose-50/30 hover:border-datepe-500 hover:bg-datepe-50/40"
          }`}
        >
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-datepe-100 text-datepe-600">
            <UploadCloud className="h-7 w-7" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            Upload your DatePe profile photo
          </h3>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Drag & drop or click to choose a JPG, PNG, or WEBP photo (max 10MB).
            We check clarity, lighting, framing, background, and authenticity—never looks.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div className="relative h-56 w-48 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm">
            <img
              src={previewUrl}
              alt="Selected profile preview"
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onSelect(null)}
              disabled={disabled}
              className="absolute right-2 top-2 rounded-full bg-slate-900/75 p-1.5 text-white hover:bg-slate-900"
              title="Remove photo"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between self-stretch text-center sm:text-left">
            <div>
              <span className="inline-block rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-datepe-600">
                Ready for analysis
              </span>
              <h3 className="mt-2 truncate text-lg font-semibold text-slate-900">
                {file?.name}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {file ? `${(file.size / 1024).toFixed(0)} KB` : ""} • Checked against
                6 weighted presentation signals + safety & fairness rules.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
              <button
                type="button"
                onClick={onAnalyze}
                disabled={disabled}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-datepe-500 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                Analyze Profile Photo
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Choose Another
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
