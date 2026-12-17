export interface SignalItem {
  label: string;
  score: number;
  weight: number;
  source: string;
}

export interface ImprovementItem {
  priority: "High" | "Medium" | "Low";
  category: string;
  action: string;
  estimatedGain: string;
}

export interface PhotoAnalysisReport {
  fileName: string;
  engineMode: string;
  suitability: {
    status: "SUITABLE" | "USABLE_WITH_FIXES" | "NOT_SUITABLE";
    label: string;
    summary: string;
  };
  rating: {
    score: number;
    rounded: number;
    label: string;
    rawWeightedScore: number;
    projectedAfterFixes: number;
  };
  whyThisRating: string;
  strengths: string[];
  weaknesses: string[];
  improvements: ImprovementItem[];
  signals: Record<string, SignalItem>;
  flags: {
    hasSunglasses: boolean;
    isFaceCovered: boolean;
    isGroupPhoto: boolean;
    isHeavilyFiltered: boolean;
    isSeverelyBlurry: boolean;
    isLowResolution: boolean;
    isBusyBackground: boolean;
    safetyFlag: boolean;
    safetyReason: string | null;
  };
  appliedPenalties: string[];
  calibrationNotes: string[];
  technicalMetrics: {
    dimensions: {
      width: number;
      height: number;
      megapixels: number;
      format: string;
      aspectRatio: number;
    };
    laplacianVariance: number;
    dynamicRange: number;
    medianLuminance: number;
    highlightClipPct: number;
    shadowClipPct: number;
    meanSaturation: number;
    extremeSatPct: number;
    subjectSeparationRatio: number;
    borderEdgeDensity: number;
  };
  fairness: {
    principle: string;
    noFaceRecognition: string;
    skinToneNeutralExposure: string;
    aiRuleReconciliation: string;
  };
}

export interface RankedPhotoReport extends PhotoAnalysisReport {
  rank: number;
  originalIndex: number;
  badge: string;
  comparisonNote: string;
}

export interface BatchComparisonReport {
  overallSummary: string;
  rankingOrder: Array<{
    rank: number;
    originalIndex: number;
    fileName: string;
    score: number;
    label: string;
    suitability: string;
  }>;
  rankedPhotos: RankedPhotoReport[];
  fairnessNote: string;
}
