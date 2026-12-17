/**
 * Bonus Feature: 3-Photo Likeability Ranker
 * -----------------------------------------
 * Evaluates 3 uploaded photos of the same user separately (using the exact same
 * rubric), orders them most-likeable first, and explains the comparative ranking.
 * Strictly NO face recognition or identity verification — photos are treated as
 * belonging to the same user as given.
 */
export function rankThreePhotos(reports) {
  const indexed = reports.map((report, idx) => ({
    originalIndex: idx + 1,
    ...report,
  }));

  // Sort highest numeric score first; tie-break by faceVisibility, then lightingAndClarity
  const ranked = [...indexed].sort((a, b) => {
    if (b.rating.score !== a.rating.score) return b.rating.score - a.rating.score;
    const faceDiff = b.signals.faceVisibility.score - a.signals.faceVisibility.score;
    if (faceDiff !== 0) return faceDiff;
    return b.signals.lightingAndClarity.score - a.signals.lightingAndClarity.score;
  });

  const best = ranked[0];
  const second = ranked[1];
  const third = ranked[2];

  const rankedWithLabels = ranked.map((item, rankIdx) => {
    const rank = rankIdx + 1;
    let badge = "Needs Improvement";
    let comparisonNote = "";

    if (rank === 1) {
      badge = "Best Primary Photo (#1)";
      const leadMargin = Number((best.rating.score - second.rating.score).toFixed(1));
      const strongestDim = getTopSignal(best.signals);
      comparisonNote =
        leadMargin > 0
          ? `Leads #2 by +${leadMargin} points thanks to stronger ${strongestDim.label.toLowerCase()} (${strongestDim.score}/10) and better overall first-impression balance.`
          : `Tied on overall score with #2, but wins the #1 tie-breaker on clearer face visibility and technical sharpness.`;
    } else if (rank === 2) {
      badge = "Strong Secondary Photo (#2)";
      const gapToFirst = Number((best.rating.score - second.rating.score).toFixed(1));
      const weakestDim = getLowestSignal(second.signals);
      comparisonNote = `Trails #1 by ${gapToFirst} points, primarily due to ${weakestDim.label.toLowerCase()} (${weakestDim.score}/10). Works well as a supporting profile photo.`;
    } else {
      badge = "Lowest Priority (#3)";
      const gapToFirst = Number((best.rating.score - third.rating.score).toFixed(1));
      const weakestDim = getLowestSignal(third.signals);
      comparisonNote = `Ranks third (${gapToFirst} points behind #1) because ${weakestDim.label.toLowerCase()} (${weakestDim.score}/10) holds back first-impression impact.`;
    }

    return {
      rank,
      badge,
      comparisonNote,
      ...item,
    };
  });

  const overallSummary = `Photo ${best.originalIndex} ("${best.fileName}") is your strongest primary DatePe photo at ${best.rating.label} (${best.rating.score}), followed by Photo ${second.originalIndex} at ${second.rating.label} (${second.rating.score}) and Photo ${third.originalIndex} at ${third.rating.label} (${third.rating.score}). All 3 photos were treated as yours as provided—no face recognition or identity matching was performed.`;

  return {
    overallSummary,
    rankingOrder: rankedWithLabels.map((r) => ({
      rank: r.rank,
      originalIndex: r.originalIndex,
      fileName: r.fileName,
      score: r.rating.score,
      label: r.rating.label,
      suitability: r.suitability.label,
    })),
    rankedPhotos: rankedWithLabels,
    fairnessNote:
      "Photos were treated as belonging to the same user as provided. Ranking is based purely on photographic quality, framing, lighting, and presentation—with zero facial recognition.",
  };
}

function getTopSignal(signals) {
  return Object.values(signals).sort((a, b) => b.score - a.score)[0];
}

function getLowestSignal(signals) {
  return Object.values(signals).sort((a, b) => a.score - b.score)[0];
}
