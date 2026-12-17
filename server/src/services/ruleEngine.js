import {
  SCORING_WEIGHTS,
  SUITABILITY_THRESHOLDS,
  HARD_RULE_PENALTIES,
  FAIRNESS_STATEMENT,
} from "../config/scoringConfig.js";

/**
 * Hybrid Rule Engine & Calibration Layer
 * --------------------------------------
 * Combines deterministic pixel metrics (imageMetrics.js) with optional Vision AI
 * output (aiVision.js). Applies explicit overrides, penalties, and score caps so
 * the system NEVER blindly prints raw AI output.
 */
export function evaluateProfilePhoto({ metrics, aiResult, fileName }) {
  const isHybridAI = Boolean(aiResult && aiResult.scores);
  const calibrationNotes = [];

  const det = metrics.deterministicScores;
  const detFlags = metrics.flags;

  // 1. Reconcile 6 Core Signal Scores (0-10)
  const signals = {};

  if (isHybridAI) {
    const aiS = aiResult.scores;

    // Lighting & Clarity: 60% deterministic pixel math + 40% Vision AI
    const aiLight = clamp(aiS.lightingAndClarity, 0, 10);
    const blendedLight = round1(det.lightingAndClarity * 0.6 + aiLight * 0.4);
    if (Math.abs(aiLight - det.lightingAndClarity) >= 2.0) {
      calibrationNotes.push(
        `Lighting & Clarity adjusted from AI (${aiLight}/10) to ${blendedLight}/10 using deterministic sharpness (${det.sharpnessScore}/10) and dynamic-range (${det.exposureScore}/10) checks.`
      );
    }

    // Pose & Framing: 35% aspect-ratio/resolution geometry + 65% AI composition
    const aiPose = clamp(aiS.poseAndFraming, 0, 10);
    const blendedPose = round1(det.framingScore * 0.35 + aiPose * 0.65);

    // Background Quality: 35% center-vs-border clutter ratio + 65% AI background semantics
    const aiBg = clamp(aiS.backgroundQuality, 0, 10);
    const blendedBg = round1(det.backgroundSeparationScore * 0.35 + aiBg * 0.65);

    // Authenticity: 35% color saturation naturalness + 65% AI authenticity check
    const aiAuth = clamp(aiS.authenticity, 0, 10);
    const blendedAuth = round1(det.naturalColorScore * 0.35 + aiAuth * 0.65);

    signals.faceVisibility = {
      label: "Face Visibility & Clarity",
      score: round1(clamp(aiS.faceVisibility, 0, 10)),
      weight: SCORING_WEIGHTS.faceVisibility,
      source: "Vision AI + Rule Guard",
    };
    signals.lightingAndClarity = {
      label: "Lighting, Sharpness & Resolution",
      score: blendedLight,
      weight: SCORING_WEIGHTS.lightingAndClarity,
      source: "Hybrid (60% Pixel CV / 40% AI)",
    };
    signals.expressionEyeContact = {
      label: "Expression & Eye Contact",
      score: round1(clamp(aiS.expressionEyeContact, 0, 10)),
      weight: SCORING_WEIGHTS.expressionEyeContact,
      source: "Vision AI",
    };
    signals.poseAndFraming = {
      label: "Pose, Composition & Framing",
      score: blendedPose,
      weight: SCORING_WEIGHTS.poseAndFraming,
      source: "Hybrid (35% Geometry / 65% AI)",
    };
    signals.backgroundQuality = {
      label: "Background Cleanliness",
      score: blendedBg,
      weight: SCORING_WEIGHTS.backgroundQuality,
      source: "Hybrid (35% Edge Ratio / 65% AI)",
    };
    signals.authenticity = {
      label: "Authenticity & Natural Look",
      score: blendedAuth,
      weight: SCORING_WEIGHTS.authenticity,
      source: "Hybrid (35% Color CV / 65% AI)",
    };
  } else {
    // Deterministic Local CV Fallback (100% functional without API key)
    calibrationNotes.push(
      "Running in Local Deterministic CV Mode (no external AI key configured). Technical signals are measured directly from pixels; semantic signals use conservative framing & focus heuristics."
    );

    const estFaceVis = round1(
      clamp(det.sharpnessScore * 0.55 + det.backgroundSeparationScore * 0.45, 2.5, 9.2)
    );
    const estExpression = round1(
      clamp(det.exposureScore * 0.5 + det.framingScore * 0.5, 4.0, 8.6)
    );

    signals.faceVisibility = {
      label: "Face Visibility & Clarity",
      score: estFaceVis,
      weight: SCORING_WEIGHTS.faceVisibility,
      source: "Deterministic Focus Heuristic",
    };
    signals.lightingAndClarity = {
      label: "Lighting, Sharpness & Resolution",
      score: det.lightingAndClarity,
      weight: SCORING_WEIGHTS.lightingAndClarity,
      source: "Deterministic Pixel CV",
    };
    signals.expressionEyeContact = {
      label: "Expression & Eye Contact",
      score: estExpression,
      weight: SCORING_WEIGHTS.expressionEyeContact,
      source: "Baseline Portrait Heuristic",
    };
    signals.poseAndFraming = {
      label: "Pose, Composition & Framing",
      score: det.framingScore,
      weight: SCORING_WEIGHTS.poseAndFraming,
      source: "Deterministic Aspect & Crop CV",
    };
    signals.backgroundQuality = {
      label: "Background Cleanliness",
      score: det.backgroundSeparationScore,
      weight: SCORING_WEIGHTS.backgroundQuality,
      source: "Deterministic Center/Border Edge CV",
    };
    signals.authenticity = {
      label: "Authenticity & Natural Look",
      score: det.naturalColorScore,
      weight: SCORING_WEIGHTS.authenticity,
      source: "Deterministic Saturation CV",
    };
  }

  // 2. Compute Raw Weighted Score
  let weightedScore = Object.values(signals).reduce(
    (sum, item) => sum + item.score * item.weight,
    0
  );
  const rawWeightedScore = round1(weightedScore);

  // 3. Merge Flags & Apply Deterministic Penalties / Hard Caps
  const aiFlags = aiResult?.flags || {};
  const activeFlags = {
    hasSunglasses: Boolean(aiFlags.hasSunglasses),
    isFaceCovered: Boolean(aiFlags.isFaceCovered),
    isGroupPhoto: Boolean(aiFlags.isGroupPhoto),
    isHeavilyFiltered: Boolean(aiFlags.isHeavilyFiltered || detFlags.isOverFilteredColor),
    isSeverelyBlurry: detFlags.isSeverelyBlurry,
    isLowResolution: detFlags.isLowResolution,
    isBusyBackground: detFlags.isBusyBackground,
    safetyFlag: Boolean(aiFlags.safetyFlag),
    safetyReason: aiFlags.safetyReason || null,
  };

  let appliedPenalties = [];
  let maxAllowedCap = 10.0;

  if (activeFlags.safetyFlag) {
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.safetyViolationMaxScore);
    appliedPenalties.push(
      `Safety & moderation flag triggered${activeFlags.safetyReason ? `: ${activeFlags.safetyReason}` : ""}. Score capped at ${HARD_RULE_PENALTIES.safetyViolationMaxScore}/10.`
    );
  }

  if (activeFlags.isFaceCovered) {
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.coveredFaceMaxScore);
    appliedPenalties.push(
      `Face appears obscured/covered — score capped at ${HARD_RULE_PENALTIES.coveredFaceMaxScore}/10 because primary dating photos need clear face visibility.`
    );
  }

  if (activeFlags.isGroupPhoto) {
    weightedScore -= HARD_RULE_PENALTIES.groupPhotoPenalty;
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.groupPhotoMaxScore);
    appliedPenalties.push(
      `Group photo detected (-${HARD_RULE_PENALTIES.groupPhotoPenalty} penalty, capped at ${HARD_RULE_PENALTIES.groupPhotoMaxScore}/10) — viewers should immediately know who the profile belongs to.`
    );
  }

  if (activeFlags.hasSunglasses) {
    weightedScore -= HARD_RULE_PENALTIES.sunglassesPenalty;
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.sunglassesMaxScore);
    appliedPenalties.push(
      `Sunglasses detected (-${HARD_RULE_PENALTIES.sunglassesPenalty} penalty, capped at ${HARD_RULE_PENALTIES.sunglassesMaxScore}/10) — hiding the eyes reduces warmth and trust.`
    );
  }

  if (activeFlags.isHeavilyFiltered) {
    weightedScore -= HARD_RULE_PENALTIES.heavyFilterPenalty;
    appliedPenalties.push(
      `Heavy filter / oversaturation detected (-${HARD_RULE_PENALTIES.heavyFilterPenalty} penalty) — natural colors feel more recent and authentic.`
    );
  }

  if (activeFlags.isSeverelyBlurry) {
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.severeBlurMaxScore);
    appliedPenalties.push(
      `Severe blur detected (Laplacian variance ${metrics.raw.laplacianVariance}) — capped at ${HARD_RULE_PENALTIES.severeBlurMaxScore}/10.`
    );
  }

  if (activeFlags.isLowResolution) {
    maxAllowedCap = Math.min(maxAllowedCap, HARD_RULE_PENALTIES.lowResolutionMaxScore);
    appliedPenalties.push(
      `Low image resolution (${metrics.dimensions.width}x${metrics.dimensions.height}px) — capped at ${HARD_RULE_PENALTIES.lowResolutionMaxScore}/10.`
    );
  }

  const finalNumeric = round1(clamp(Math.min(weightedScore, maxAllowedCap), 1.0, 10.0));
  const displayScoreOutOf10 = Math.round(finalNumeric);

  // 4. Determine Suitability Verdict
  let suitability;
  if (
    activeFlags.safetyFlag ||
    activeFlags.isFaceCovered ||
    finalNumeric < SUITABILITY_THRESHOLDS.borderlineMin
  ) {
    suitability = {
      status: "NOT_SUITABLE",
      label: "Not Suitable for Profile",
      summary:
        "Do not use this as your primary DatePe photo. Key clarity, framing, or visibility signals hold it back from making a strong first impression.",
    };
  } else if (finalNumeric >= SUITABILITY_THRESHOLDS.suitableMin) {
    suitability = {
      status: "SUITABLE",
      label: "Good & Suitable for DatePe",
      summary:
        "Strong choice for your DatePe profile. It presents clear visual quality, balanced framing, and approachable presentation.",
    };
  } else {
    suitability = {
      status: "USABLE_WITH_FIXES",
      label: "Usable, But Needs Improvements",
      summary:
        "Okay as a secondary photo, but a few targeted fixes to lighting, framing, or background will noticeably improve first-impression likeability.",
    };
  }

  // 5. Build Strengths, Weaknesses & Concrete Action Plan ("Why that rating" + "How to improve")
  const { strengths, weaknesses, improvements, projectedScore } = buildNarrative({
    signals,
    metrics,
    activeFlags,
    aiResult,
    finalNumeric,
    appliedPenalties,
  });

  const whyThisRating = buildWhyExplanation({
    finalNumeric,
    displayScoreOutOf10,
    signals,
    strengths,
    weaknesses,
    appliedPenalties,
  });

  return {
    fileName: fileName || "uploaded-photo",
    engineMode: isHybridAI ? `Hybrid CV + ${aiResult.provider}` : "Local Deterministic CV Engine",
    suitability,
    rating: {
      score: finalNumeric,
      rounded: displayScoreOutOf10,
      label: `${displayScoreOutOf10}/10`,
      rawWeightedScore,
      projectedAfterFixes: projectedScore,
    },
    whyThisRating,
    strengths,
    weaknesses,
    improvements,
    signals,
    flags: activeFlags,
    appliedPenalties,
    calibrationNotes,
    technicalMetrics: {
      dimensions: metrics.dimensions,
      ...metrics.raw,
    },
    fairness: FAIRNESS_STATEMENT,
  };
}

function buildNarrative({ signals, metrics, activeFlags, aiResult, finalNumeric, appliedPenalties }) {
  const strengths = [];
  const weaknesses = [];
  const improvements = [];

  // Pull AI observations if available
  if (aiResult?.observations?.strengths?.length) {
    strengths.push(...aiResult.observations.strengths.slice(0, 3));
  }
  if (aiResult?.observations?.weaknesses?.length) {
    weaknesses.push(...aiResult.observations.weaknesses.slice(0, 3));
  }
  if (aiResult?.observations?.actionableTips?.length) {
    aiResult.observations.actionableTips.slice(0, 3).forEach((tip, i) => {
      improvements.push({
        priority: i === 0 ? "High" : "Medium",
        category: "Presentation",
        action: tip,
        estimatedGain: "+0.8 to +1.2",
      });
    });
  }

  // Always augment with deterministic pixel-verified insights
  const { width, height, aspectRatio } = metrics.dimensions;
  const { highlightClipPct, shadowClipPct, subjectSeparationRatio, laplacianVariance } = metrics.raw;

  if (!activeFlags.isLowResolution && Math.min(width, height) >= 800) {
    pushUnique(strengths, `Crisp high-resolution image (${width}×${height}px) that stays sharp on modern phone screens.`);
  }
  if (!activeFlags.isSeverelyBlurry && laplacianVariance >= 160) {
    pushUnique(strengths, "Sharp focus with clear facial/subject detail and minimal motion blur.");
  }
  if (aspectRatio >= 0.62 && aspectRatio <= 0.88) {
    pushUnique(strengths, `Portrait aspect ratio (${aspectRatio}) fits mobile dating cards naturally without awkward cropping.`);
  }
  if (subjectSeparationRatio >= 1.15) {
    pushUnique(strengths, "Good subject-to-background separation keeps attention on you rather than background clutter.");
  }
  if (!metrics.flags.hasHarshHighlights && !metrics.flags.hasCrushedShadows && metrics.raw.dynamicRange >= 90) {
    pushUnique(strengths, "Balanced lighting and dynamic range without harsh glare or crushed shadows.");
  }

  // Deterministic weaknesses + concrete improvement steps
  if (activeFlags.isLowResolution) {
    pushUnique(weaknesses, `Resolution is too low (${width}×${height}px), causing pixelation when displayed full-screen.`);
    improvements.push({
      priority: "High",
      category: "Resolution",
      action: "Upload the original camera file (at least 800×1000px) instead of a compressed screenshot or forwarded thumbnail.",
      estimatedGain: "+1.0 to +1.5",
    });
  }

  if (activeFlags.isSeverelyBlurry || metrics.flags.isModeratelySoft) {
    pushUnique(weaknesses, "Noticeable softness or motion blur reduces clarity and first-impression trust.");
    improvements.push({
      priority: "High",
      category: "Sharpness",
      action: "Retake with the rear camera in steady light, tap your face to lock focus, and avoid digital zoom.",
      estimatedGain: "+1.0 to +1.5",
    });
  }

  if (metrics.flags.hasHarshHighlights || metrics.flags.hasCrushedShadows) {
    pushUnique(
      weaknesses,
      `Uneven exposure (${highlightClipPct}% blown highlights, ${shadowClipPct}% deep shadows) obscures detail.`
    );
    improvements.push({
      priority: "High",
      category: "Lighting",
      action: "Face a soft natural light source (like a window or open shade during golden hour) rather than standing with bright light behind you.",
      estimatedGain: "+0.8 to +1.2",
    });
  }

  if (aspectRatio > 1.15) {
    pushUnique(weaknesses, `Wide landscape framing (${aspectRatio} ratio) gets tightly cropped on vertical dating app cards.`);
    improvements.push({
      priority: "Medium",
      category: "Framing",
      action: "Crop into a 4:5 vertical portrait from chest-up with your eyes near the upper third of the frame.",
      estimatedGain: "+0.5 to +0.8",
    });
  }

  if (activeFlags.isBusyBackground) {
    pushUnique(weaknesses, "Background has high visual clutter that competes with you for attention.");
    improvements.push({
      priority: "Medium",
      category: "Background",
      action: "Step 2–3 meters away from the background or use Portrait mode / a clean outdoor backdrop (cafe, park, textured wall).",
      estimatedGain: "+0.6 to +1.0",
    });
  }

  if (activeFlags.isGroupPhoto) {
    pushUnique(weaknesses, "Multiple people appear in the frame, making it unclear who the profile belongs to.");
    improvements.push({
      priority: "High",
      category: "Solo Framing",
      action: "Use a clear solo photo for your main slot and save group photos for slot 4 or 5.",
      estimatedGain: "+1.5",
    });
  }

  if (activeFlags.hasSunglasses) {
    pushUnique(weaknesses, "Sunglasses hide your eyes, which noticeably lowers perceived warmth and approachability.");
    improvements.push({
      priority: "High",
      category: "Eye Contact",
      action: "Remove sunglasses so your eyes are clearly visible and look comfortably toward the camera.",
      estimatedGain: "+1.2",
    });
  }

  if (activeFlags.isHeavilyFiltered) {
    pushUnique(weaknesses, "Color saturation looks heavily edited or filtered, which can feel less authentic.");
    improvements.push({
      priority: "Medium",
      category: "Authenticity",
      action: "Use natural color tones without beauty filters or heavy saturation presets so the photo feels real and recent.",
      estimatedGain: "+0.7 to +1.0",
    });
  }

  // Ensure even high-scoring photos get at least 1-2 thoughtful polish tips
  if (improvements.length === 0) {
    improvements.push({
      priority: "Low",
      category: "Polish",
      action: "Keep this as your lead photo and pair it with a full-body candid or hobby photo in slot 2 to round out your profile.",
      estimatedGain: "+0.3 to +0.5",
    });
  }

  if (strengths.length === 0) {
    strengths.push("Image uploaded cleanly and passed basic technical format checks.");
  }

  const potentialLift = finalNumeric >= 9.0 ? 0.5 : finalNumeric >= 7.5 ? 1.2 : 2.3;
  const projectedScore = Math.min(9.5, round1(finalNumeric + potentialLift));

  return {
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 4),
    improvements: improvements.slice(0, 4),
    projectedScore,
  };
}

function buildWhyExplanation({ finalNumeric, displayScoreOutOf10, signals, strengths, weaknesses, appliedPenalties }) {
  const sorted = Object.values(signals).sort((a, b) => b.score - a.score);
  const topSignal = sorted[0];
  const weakestSignal = sorted[sorted.length - 1];

  if (finalNumeric >= 8.5) {
    return `This photo earned a ${displayScoreOutOf10}/10 (${finalNumeric}) because it scores strongly across key presentation factors—especially ${topSignal.label.toLowerCase()} (${topSignal.score}/10)—with no major visibility or quality blockers.`;
  }

  const blockerText =
    appliedPenalties.length > 0
      ? ` It was also held back by a rule-based cap/penalty (${appliedPenalties[0]}).`
      : "";

  return `This photo scored ${displayScoreOutOf10}/10 (${finalNumeric}) rather than higher because while ${topSignal.label.toLowerCase()} is a relative strength (${topSignal.score}/10), ${weakestSignal.label.toLowerCase()} scored ${weakestSignal.score}/10.${blockerText} Addressing the top improvement steps below can realistically lift it into the 8–9/10 range.`;
}

function pushUnique(arr, text) {
  if (!arr.includes(text)) arr.push(text);
}

function clamp(val, min, max) {
  const n = Number(val);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function round1(val) {
  return Number(Number(val).toFixed(1));
}
