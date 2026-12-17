/**
 * Centralized Scoring Rubric, Weights, Thresholds & Fairness Guardrails
 * ---------------------------------------------------------------------
 * Keeping all weights and caps in one config file makes the scoring logic
 * auditable, testable, and easy to tune (including live during code reviews).
 */

export const SCORING_WEIGHTS = {
  faceVisibility: 0.22,     // Clear, unobstructed view of the person's face
  lightingAndClarity: 0.20, // Sharpness, resolution, balanced exposure (skin-tone-neutral)
  expressionEyeContact: 0.18, // Warmth, natural expression, approachable eye contact
  poseAndFraming: 0.15,     // Composition, portrait aspect ratio, headroom/framing
  backgroundQuality: 0.13,  // Clean vs. distracting/cluttered background
  authenticity: 0.12,       // Real, natural, recent look (not over-filtered/AI-plastic)
};

// Verify weights sum to 1.00
export const WEIGHT_SUM = Object.values(SCORING_WEIGHTS).reduce((a, b) => a + b, 0);

export const SUITABILITY_THRESHOLDS = {
  suitableMin: 7.0,       // >= 7.0 -> "Suitable"
  borderlineMin: 5.0,     // 5.0 - 6.9 -> "Usable with Improvements"
  // < 5.0 or hard cap triggered -> "Not Suitable"
};

export const HARD_RULE_PENALTIES = {
  groupPhotoPenalty: 1.5,
  groupPhotoMaxScore: 6.0,
  sunglassesPenalty: 1.2,
  sunglassesMaxScore: 7.5,
  coveredFaceMaxScore: 4.0,
  heavyFilterPenalty: 1.0,
  severeBlurMaxScore: 5.5,
  lowResolutionMaxScore: 5.5,
  safetyViolationMaxScore: 1.0,
};

export const TECHNICAL_THRESHOLDS = {
  minRecommendedWidth: 600,
  minRecommendedHeight: 600,
  hardMinDimension: 400,
  blurSevereLaplacian: 45,
  blurModerateLaplacian: 110,
  sharpGoodLaplacian: 240,
  maxAcceptableHighlightClipPct: 12,
  maxAcceptableShadowClipPct: 18,
  minDynamicRange: 75,
  overSaturatedMean: 0.58,
};

export const FAIRNESS_STATEMENT = {
  principle:
    "Likeability measures photo quality and presentation only — never physical attractiveness, gender, age, ethnicity, skin tone, or personal identity.",
  noFaceRecognition:
    "Zero facial recognition, biometric embeddings, or identity matching are used. In 3-photo mode, photos are treated as belonging to the same user as provided.",
  skinToneNeutralExposure:
    "Lighting is evaluated via dynamic range (p95 - p05 luminance) and blown-out/crushed clipping ratios rather than raw average brightness, avoiding bias against darker or lighter skin tones.",
  aiRuleReconciliation:
    "When a Vision AI model is enabled, its semantic scores are cross-checked against deterministic pixel metrics (sharpness, resolution, clipping, saturation) and bounded by explicit rule caps.",
};
