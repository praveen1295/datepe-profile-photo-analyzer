import sharp from "sharp";
import { TECHNICAL_THRESHOLDS } from "../config/scoringConfig.js";

/**
 * Deterministic Computer-Vision & Image Signal Analyzer (Zero AI required)
 * Computes objective technical signals directly from pixel buffers using sharp:
 *  - Dimensions, megapixels, orientation & aspect ratio
 *  - Sharpness / blur via 3x3 Laplacian variance
 *  - Skin-tone-neutral lighting (dynamic range + highlight/shadow clipping)
 *  - Center-vs-border edge density (subject separation vs. background clutter)
 *  - HSV saturation statistics (heavy filter / artificial look detector)
 */
export async function extractImageMetrics(buffer) {
  const image = sharp(buffer, { failOn: "none" });
  const metadata = await image.metadata();

  const width = metadata.width || 0;
  const height = metadata.height || 0;
  const format = metadata.format || "unknown";
  const aspectRatio = height > 0 ? Number((width / height).toFixed(2)) : 1;
  const minDim = Math.min(width, height);
  const megapixels = Number(((width * height) / 1_000_000).toFixed(2));

  // Normalize to a 320px-wide working buffer for fast, deterministic pixel math
  const sampleWidth = 320;
  const { data: rgbData, info } = await sharp(buffer, { failOn: "none" })
    .rotate() // Respect EXIF orientation
    .resize({ width: sampleWidth, withoutEnlargement: false })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const pixelCount = w * h;

  const gray = new Float32Array(pixelCount);
  const hist = new Uint32Array(256);

  let satSum = 0;
  let extremeSatCount = 0;
  let clippedHighlights = 0;
  let clippedShadows = 0;

  // Lighting + Filter check for every pixel
  for (let i = 0, p = 0; i < pixelCount; i++, p += 3) {
    const r = rgbData[p];
    const g = rgbData[p + 1];
    const b = rgbData[p + 2];

    // Rec. 709 perceptual luminance
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    gray[i] = lum;
    const lumBin = Math.max(0, Math.min(255, Math.round(lum)));
    hist[lumBin]++;

    if (lum >= 248) clippedHighlights++;
    if (lum <= 8) clippedShadows++;

    // HSV saturation
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    satSum += sat;
    if (sat > 0.78) extremeSatCount++;
  }

  // Percentiles for skin-tone-neutral dynamic range (p05 to p95)
  const p05 = percentileFromHist(hist, pixelCount, 0.05);
  const p50 = percentileFromHist(hist, pixelCount, 0.50);
  const p95 = percentileFromHist(hist, pixelCount, 0.95);
  const dynamicRange = p95 - p05;

  const highlightClipPct = Number(((clippedHighlights / pixelCount) * 100).toFixed(1));
  const shadowClipPct = Number(((clippedShadows / pixelCount) * 100).toFixed(1));
  const meanSaturation = Number((satSum / pixelCount).toFixed(3));
  const extremeSatPct = Number(((extremeSatCount / pixelCount) * 100).toFixed(1));

  // 3x3 Laplacian variance for sharpness + center vs. border focus separation
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;

  let centerEdgeSum = 0;
  let centerCount = 0;
  let borderEdgeSum = 0;
  let borderCount = 0;

  // Center portrait zone: middle 50% width, upper-middle 55% height
  const cxMin = Math.floor(w * 0.25);
  const cxMax = Math.floor(w * 0.75);
  const cyMin = Math.floor(h * 0.12);
  const cyMax = Math.floor(h * 0.68);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const lap =
        gray[idx - w] +
        gray[idx + w] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];

      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;

      const absLap = Math.abs(lap);
      if (x >= cxMin && x <= cxMax && y >= cyMin && y <= cyMax) {
        centerEdgeSum += absLap;
        centerCount++;
      } else {
        borderEdgeSum += absLap;
        borderCount++;
      }
    }
  }

  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const laplacianVariance = Number(
    Math.max(0, lapSqSum / Math.max(1, lapCount) - lapMean * lapMean).toFixed(1)
  );

  const centerEdgeAvg = centerCount > 0 ? centerEdgeSum / centerCount : 0;
  const borderEdgeAvg = borderCount > 0 ? borderEdgeSum / borderCount : 0;
  // Ratio > 1.15 means subject in center is sharper/cleaner than background (bokeh / clean framing)
  const subjectSeparationRatio = Number(
    (centerEdgeAvg / Math.max(1, borderEdgeAvg)).toFixed(2)
  );

  // Convert raw metrics into normalized 0-10 deterministic sub-scores
  const resolutionScore = scoreResolution(width, height, minDim);
  const sharpnessScore = scoreSharpness(laplacianVariance);
  const exposureScore = scoreExposure(dynamicRange, highlightClipPct, shadowClipPct);
  const framingScore = scoreAspectRatio(aspectRatio);
  const backgroundSeparationScore = scoreBackgroundSeparation(
    subjectSeparationRatio,
    borderEdgeAvg
  );
  const naturalColorScore = scoreColorNaturalness(meanSaturation, extremeSatPct);

  return {
    dimensions: { width, height, megapixels, format, aspectRatio },
    raw: {
      laplacianVariance,
      dynamicRange,
      medianLuminance: p50,
      highlightClipPct,
      shadowClipPct,
      meanSaturation,
      extremeSatPct,
      subjectSeparationRatio,
      borderEdgeDensity: Number(borderEdgeAvg.toFixed(1)),
    },
    deterministicScores: {
      resolutionScore,
      sharpnessScore,
      exposureScore,
      lightingAndClarity: Number(
        (sharpnessScore * 0.45 + exposureScore * 0.35 + resolutionScore * 0.20).toFixed(1)
      ),
      framingScore,
      backgroundSeparationScore,
      naturalColorScore,
    },
    flags: {
      isLowResolution: minDim < TECHNICAL_THRESHOLDS.hardMinDimension,
      isSeverelyBlurry: laplacianVariance < TECHNICAL_THRESHOLDS.blurSevereLaplacian,
      isModeratelySoft:
        laplacianVariance >= TECHNICAL_THRESHOLDS.blurSevereLaplacian &&
        laplacianVariance < TECHNICAL_THRESHOLDS.blurModerateLaplacian,
      hasHarshHighlights:
        highlightClipPct > TECHNICAL_THRESHOLDS.maxAcceptableHighlightClipPct,
      hasCrushedShadows:
        shadowClipPct > TECHNICAL_THRESHOLDS.maxAcceptableShadowClipPct,
      isOverFilteredColor:
        meanSaturation > TECHNICAL_THRESHOLDS.overSaturatedMean || extremeSatPct > 22,
      isBusyBackground: subjectSeparationRatio < 0.85 && borderEdgeAvg > 14,
    },
  };
}

function percentileFromHist(hist, total, p) {
  const target = total * p;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= target) return i;
  }
  return 255;
}

function scoreResolution(width, height, minDim) {
  if (minDim < 320) return 2.5;
  if (minDim < 400) return 4.5;
  if (minDim < 600) return 6.5;
  if (minDim < 900) return 8.2;
  return 9.6;
}

function scoreSharpness(lapVar) {
  const { blurSevereLaplacian, blurModerateLaplacian, sharpGoodLaplacian } =
    TECHNICAL_THRESHOLDS;
  if (lapVar < blurSevereLaplacian) return Number(Math.max(1.5, (lapVar / blurSevereLaplacian) * 4.0).toFixed(1));
  if (lapVar < blurModerateLaplacian) {
    const t = (lapVar - blurSevereLaplacian) / (blurModerateLaplacian - blurSevereLaplacian);
    return Number((4.2 + t * 2.8).toFixed(1));
  }
  if (lapVar < sharpGoodLaplacian) {
    const t = (lapVar - blurModerateLaplacian) / (sharpGoodLaplacian - blurModerateLaplacian);
    return Number((7.0 + t * 2.2).toFixed(1));
  }
  return 9.5;
}

function scoreExposure(dynamicRange, highlightClipPct, shadowClipPct) {
  let score = 9.2;
  if (dynamicRange < 60) score -= 2.8;
  else if (dynamicRange < TECHNICAL_THRESHOLDS.minDynamicRange) score -= 1.4;

  if (highlightClipPct > 20) score -= 2.4;
  else if (highlightClipPct > TECHNICAL_THRESHOLDS.maxAcceptableHighlightClipPct) score -= 1.2;

  if (shadowClipPct > 28) score -= 2.2;
  else if (shadowClipPct > TECHNICAL_THRESHOLDS.maxAcceptableShadowClipPct) score -= 1.1;

  return Number(Math.max(2.0, Math.min(9.8, score)).toFixed(1));
}

function scoreAspectRatio(ar) {
  // Dating app cards favor portrait (4:5 = 0.80, 3:4 = 0.75, 2:3 = 0.67) or 1:1 square
  if (ar >= 0.62 && ar <= 0.88) return 9.4; // Ideal mobile portrait
  if (ar > 0.88 && ar <= 1.05) return 8.4;  // Square
  if (ar > 1.05 && ar <= 1.45) return 7.0;  // Mild landscape (needs crop on mobile)
  if (ar < 0.62 && ar >= 0.45) return 7.4;  // Tall screenshot/story ratio
  return 5.5; // Extreme panorama or ultra-narrow strip
}

function scoreBackgroundSeparation(ratio, borderEdgeAvg) {
  if (ratio >= 1.35) return 9.2;
  if (ratio >= 1.05) return 8.0;
  if (ratio >= 0.85) return 6.8;
  if (borderEdgeAvg > 16) return 4.8;
  return 5.8;
}

function scoreColorNaturalness(meanSat, extremeSatPct) {
  let score = 9.0;
  if (meanSat > 0.62 || extremeSatPct > 25) score -= 2.8;
  else if (meanSat > 0.52 || extremeSatPct > 15) score -= 1.3;
  else if (meanSat < 0.06) score -= 1.2; // Black & white / washed out can feel less authentic as primary photo
  return Number(Math.max(3.0, Math.min(9.6, score)).toFixed(1));
}
