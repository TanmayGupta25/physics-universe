/**
 * Far-Field Analytical Double-Slit Quantum Interference & Diffraction Model.
 *
 * Physical Model & Assumptions:
 * - Far-field (Fraunhofer) regime: screen distance L >> slit separation d, slit width a, and wavelength lambda.
 * - Equal-amplitude coherent slit contributions with finite-slit sinc diffraction envelope:
 *     beta(x) = (pi * a / lambda) * sin(theta)
 *     delta_phi(x) = (2 * pi * d / lambda) * sin(theta), where sin(theta) = x / sqrt(x^2 + L^2)
 *     Psi_1(x) = A * sinc(beta) * exp(-i * delta_phi / 2)
 *     Psi_2(x) = A * sinc(beta) * exp(+i * delta_phi / 2)
 * - Partial coherence (which-path decoherence parameter gamma in [0, 1]):
 *     P(x) = |Psi_1|^2 + |Psi_2|^2 + 2 * gamma * Re(Psi_1^* * Psi_2)   (two slits)
 *     P(x) = |Psi_1|^2                                                 (one slit)
 *   At gamma = 1, P(x) = |Psi_1 + Psi_2|^2 (full coherent interference).
 *   At gamma = 0, the cross-term vanishes completely (incoherent classical sum).
 *
 * Internal Units: SI (meters).
 */

export interface ComplexAmplitude {
  re: number;
  im: number;
}

export interface DoubleSlitParameters {
  slitCount: 1 | 2;
  slitSeparationMeters: number; // d > 0 (relevant for 2 slits)
  slitWidthMeters: number; // a > 0
  wavelengthMeters: number; // lambda > 0
  screenDistanceMeters: number; // L > 0
  coherenceGamma: number; // gamma in [0, 1]
  screenHalfWidthMeters: number; // x_max > 0
}

export interface DoubleSlitSamplePoint {
  xMeters: number;
  psi1Real: number;
  psi2Real: number;
  psiTotalReal: number;
  rawIntensity: number;
  normalizedDensity: number; // p(x) such that integral over [-x_max, x_max] = 1
}

export interface DoubleSlitDistribution {
  params: DoubleSlitParameters;
  points: DoubleSlitSamplePoint[];
  cdf: number[]; // cumulative probabilities matching points[], cdf[0] = 0, cdf[last] = 1
  normalizationIntegral: number; // integral of normalizedDensity over [-x_max, x_max]
  expectedFringeSpacingMeters: number | null; // lambda * L / d for 2 slits
}

export interface EmpiricalHistogramComparison {
  binCentersMeters: number[];
  empiricalFreq: number[];
  theoreticalFreq: number[];
  totalVariationDistance: number; // 0.5 * sum |p_emp - p_theo| in [0, 1]
  rmse: number;
  totalHits: number;
}

function sincUnnormalized(u: number): number {
  if (Math.abs(u) < 1e-7) {
    // Taylor series: sin(u)/u = 1 - u^2/6 + u^4/120
    const u2 = u * u;
    return 1 - u2 / 6 + (u2 * u2) / 120;
  }
  return Math.sin(u) / u;
}

export function validateDoubleSlitParameters(params: DoubleSlitParameters): void {
  if (params.slitCount !== 1 && params.slitCount !== 2) {
    throw new Error(`slitCount must be 1 or 2 (received ${params.slitCount}).`);
  }
  if (!Number.isFinite(params.slitWidthMeters) || params.slitWidthMeters <= 0) {
    throw new Error(`slitWidthMeters must be finite and > 0 (received ${params.slitWidthMeters}).`);
  }
  if (!Number.isFinite(params.slitSeparationMeters) || params.slitSeparationMeters <= 0) {
    throw new Error(
      `slitSeparationMeters must be finite and > 0 (received ${params.slitSeparationMeters}).`
    );
  }
  if (!Number.isFinite(params.wavelengthMeters) || params.wavelengthMeters <= 0) {
    throw new Error(`wavelengthMeters must be finite and > 0 (received ${params.wavelengthMeters}).`);
  }
  if (!Number.isFinite(params.screenDistanceMeters) || params.screenDistanceMeters <= 0) {
    throw new Error(
      `screenDistanceMeters must be finite and > 0 (received ${params.screenDistanceMeters}).`
    );
  }
  if (
    !Number.isFinite(params.coherenceGamma) ||
    params.coherenceGamma < 0 ||
    params.coherenceGamma > 1
  ) {
    throw new Error(`coherenceGamma must be in [0, 1] (received ${params.coherenceGamma}).`);
  }
  if (
    !Number.isFinite(params.screenHalfWidthMeters) ||
    params.screenHalfWidthMeters <= 0
  ) {
    throw new Error(
      `screenHalfWidthMeters must be finite and > 0 (received ${params.screenHalfWidthMeters}).`
    );
  }
}

/**
 * Evaluates complex slit amplitudes Psi_1(x), Psi_2(x), coherent sum, and unnormalized
 * intensity P(x) at transverse screen coordinate xMeters.
 */
export function evaluateDoubleSlitAtX(
  xMeters: number,
  params: DoubleSlitParameters
): {
  psi1: ComplexAmplitude;
  psi2: ComplexAmplitude;
  psiTotal: ComplexAmplitude;
  intensity: number;
} {
  const {
    slitCount,
    slitSeparationMeters: d,
    slitWidthMeters: a,
    wavelengthMeters: lambda,
    screenDistanceMeters: L,
    coherenceGamma: gamma,
  } = params;

  const sinTheta = xMeters / Math.hypot(xMeters, L);
  const beta = (Math.PI * a * sinTheta) / lambda;
  const envelope = sincUnnormalized(beta);

  if (slitCount === 1) {
    const psi1: ComplexAmplitude = { re: envelope, im: 0 };
    const psi2: ComplexAmplitude = { re: 0, im: 0 };
    const intensity = Math.max(0, envelope * envelope);
    return { psi1, psi2, psiTotal: psi1, intensity };
  }

  const halfPhase = (Math.PI * d * sinTheta) / lambda; // delta_phi / 2
  const cosH = Math.cos(halfPhase);
  const sinH = Math.sin(halfPhase);

  // Equal-amplitude coherent slit contributions with opposite phase offsets
  const amp = envelope / Math.SQRT2;
  const psi1: ComplexAmplitude = { re: amp * cosH, im: -amp * sinH };
  const psi2: ComplexAmplitude = { re: amp * cosH, im: amp * sinH };
  const psiTotal: ComplexAmplitude = {
    re: psi1.re + psi2.re,
    im: psi1.im + psi2.im,
  };

  // P(x) = |Psi_1|^2 + |Psi_2|^2 + 2 * gamma * Re(Psi_1^* * Psi_2)
  const p1 = psi1.re * psi1.re + psi1.im * psi1.im;
  const p2 = psi2.re * psi2.re + psi2.im * psi2.im;
  const crossReal = psi1.re * psi2.re + psi1.im * psi2.im;
  const intensity = Math.max(0, p1 + p2 + 2 * gamma * crossReal);

  return { psi1, psi2, psiTotal, intensity };
}

/**
 * Computes the normalized probability density p(x) and cumulative distribution function
 * over [-screenHalfWidthMeters, +screenHalfWidthMeters].
 */
export function buildDoubleSlitDistribution(
  params: DoubleSlitParameters,
  numGridPoints: number = 400
): DoubleSlitDistribution {
  validateDoubleSlitParameters(params);
  const count = Math.max(64, Math.round(numGridPoints));
  const xMax = params.screenHalfWidthMeters;
  const dx = (2 * xMax) / count;

  const rawPoints: Array<{
    xMeters: number;
    psi1Real: number;
    psi2Real: number;
    psiTotalReal: number;
    rawIntensity: number;
  }> = [];

  for (let i = 0; i <= count; i++) {
    const x = -xMax + i * dx;
    const ev = evaluateDoubleSlitAtX(x, params);
    rawPoints.push({
      xMeters: x,
      psi1Real: ev.psi1.re,
      psi2Real: ev.psi2.re,
      psiTotalReal: ev.psiTotal.re,
      rawIntensity: ev.intensity,
    });
  }

  // Trapezoidal integral for normalization
  let rawArea = 0;
  for (let i = 0; i < count; i++) {
    rawArea += 0.5 * (rawPoints[i].rawIntensity + rawPoints[i + 1].rawIntensity) * dx;
  }
  const safeArea = rawArea > 0 && Number.isFinite(rawArea) ? rawArea : 2 * xMax;

  const points: DoubleSlitSamplePoint[] = rawPoints.map((pt) => ({
    ...pt,
    normalizedDensity: rawArea > 0 ? pt.rawIntensity / safeArea : 1 / (2 * xMax),
  }));

  // Build exact trapezoidal CDF in [0, 1]
  const cdf: number[] = new Array(points.length).fill(0);
  for (let i = 0; i < count; i++) {
    const trap =
      0.5 * (points[i].normalizedDensity + points[i + 1].normalizedDensity) * dx;
    cdf[i + 1] = cdf[i] + trap;
  }
  const totalCdf = cdf[count] > 0 ? cdf[count] : 1;
  for (let i = 0; i <= count; i++) {
    cdf[i] = Math.min(1, Math.max(0, cdf[i] / totalCdf));
  }
  cdf[0] = 0;
  cdf[count] = 1;

  // Verify normalization integral
  let normalizationIntegral = 0;
  for (let i = 0; i < count; i++) {
    normalizationIntegral +=
      0.5 * (points[i].normalizedDensity + points[i + 1].normalizedDensity) * dx;
  }

  const expectedFringeSpacingMeters =
    params.slitCount === 2
      ? (params.wavelengthMeters * params.screenDistanceMeters) /
        params.slitSeparationMeters
      : null;

  return {
    params,
    points,
    cdf,
    normalizationIntegral,
    expectedFringeSpacingMeters,
  };
}

/**
 * Deterministic Mulberry32 PRNG for reproducible particle-detection sampling.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Samples `count` particle detection positions x (in meters) from the calculated
 * probability distribution using inverse-CDF sampling with linear interpolation.
 */
export function sampleDetectionsInverseCdf(
  distribution: DoubleSlitDistribution,
  count: number,
  rng: () => number
): number[] {
  const safeCount = Math.max(0, Math.round(count));
  const { points, cdf } = distribution;
  if (safeCount === 0 || points.length < 2) return [];

  const n = cdf.length - 1;
  const results: number[] = new Array(safeCount);

  for (let k = 0; k < safeCount; k++) {
    const u = rng();
    // Binary search for cdf[lo] <= u <= cdf[lo + 1]
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid + 1] < u) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    const c0 = cdf[lo];
    const c1 = cdf[lo + 1];
    const frac = c1 > c0 ? (u - c0) / (c1 - c0) : 0;
    const x0 = points[lo].xMeters;
    const x1 = points[lo + 1].xMeters;
    results[k] = x0 + frac * (x1 - x0);
  }

  return results;
}

/**
 * Bins empirical detections and compares them quantitatively against the theoretical
 * probability distribution over [-x_max, +x_max].
 */
export function compareEmpiricalToTheory(
  hitsMeters: ReadonlyArray<number>,
  distribution: DoubleSlitDistribution,
  numBins: number = 40
): EmpiricalHistogramComparison {
  const bins = Math.max(8, Math.round(numBins));
  const xMax = distribution.params.screenHalfWidthMeters;
  const binWidth = (2 * xMax) / bins;

  const counts = new Array(bins).fill(0);
  let validHits = 0;
  for (const x of hitsMeters) {
    if (!Number.isFinite(x)) continue;
    const idx = Math.floor((x + xMax) / binWidth);
    const clampedIdx = Math.max(0, Math.min(bins - 1, idx));
    counts[clampedIdx]++;
    validHits++;
  }

  const binCentersMeters: number[] = new Array(bins);
  const empiricalFreq: number[] = new Array(bins);
  const theoreticalFreq: number[] = new Array(bins);

  // Theoretical probability mass per bin using CDF difference
  const { points, cdf } = distribution;
  const nGrid = points.length - 1;

  const interpCdf = (x: number): number => {
    if (x <= -xMax) return 0;
    if (x >= xMax) return 1;
    const pos = ((x + xMax) / (2 * xMax)) * nGrid;
    const i = Math.min(nGrid - 1, Math.max(0, Math.floor(pos)));
    const frac = pos - i;
    return cdf[i] + frac * (cdf[i + 1] - cdf[i]);
  };

  let tvdSum = 0;
  let sqErrSum = 0;

  for (let b = 0; b < bins; b++) {
    const left = -xMax + b * binWidth;
    const right = left + binWidth;
    binCentersMeters[b] = 0.5 * (left + right);

    const emp = validHits > 0 ? counts[b] / validHits : 0;
    const theo = Math.max(0, interpCdf(right) - interpCdf(left));
    empiricalFreq[b] = emp;
    theoreticalFreq[b] = theo;

    tvdSum += Math.abs(emp - theo);
    sqErrSum += (emp - theo) ** 2;
  }

  return {
    binCentersMeters,
    empiricalFreq,
    theoreticalFreq,
    totalVariationDistance: validHits > 0 ? 0.5 * tvdSum : 1,
    rmse: Math.sqrt(sqErrSum / bins),
    totalHits: validHits,
  };
}
