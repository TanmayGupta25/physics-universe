import {
  ELECTRON_MASS_KG,
  HBAR_SI,
  joulesToEv,
  NM_TO_METERS,
} from './quantumWell';

/**
 * Pure Analytical & Numerical-Diagnostic Engine for the
 * 1D Non-Relativistic Quantum Harmonic Oscillator:
 *   V(x) = 0.5 * m * omega^2 * x^2
 *
 * Internal Unit Convention: SI (m, kg, s, J, rad/s, Hz).
 * Uses the directly normalized Hermite-Gaussian recurrence phi_n(xi) so
 * arbitrary quantum numbers (n = 0..20+) evaluate without factorial or 2^n overflow.
 *
 * Classical comparison uses exact cell-averaged time-sampled position density:
 *   P_cl(x) = 1 / (pi * sqrt(x_max^2 - x^2)) for |x| < x_max, 0 otherwise,
 * averaged analytically over each grid cell via arcsin(u/x_max) to remain finite
 * at the turning points +-x_max.
 */

export const MAX_SUPPORTED_HARMONIC_N = 20;

export interface HarmonicOscillatorParams {
  quantumNumber: number; // integer n in [0, 20]
  massKg: number; // m > 0
  angularFrequencyRadS: number; // omega > 0
  xMaxMeters: number; // symmetric domain [-xMax, +xMax], xMax > 0
  gridSize: number; // >= 64
}

export interface HarmonicSamplePoint {
  xMeters: number;
  xNm: number;
  xi: number; // dimensionless x / a_ho
  potentialJ: number;
  potentialEv: number;
  psi: number; // psi_n(x) [m^(-1/2)]
  probabilityDensity: number; // |psi_n(x)|^2 [m^(-1)]
  classicalDensity: number; // cell-averaged P_cl(x) [m^(-1)]
}

export interface HarmonicEnergyLevel {
  n: number;
  energyJ: number;
  energyEv: number;
}

export interface HarmonicExpectationValues {
  meanX: number; // 0
  meanP: number; // 0
  meanX2: number; // (n + 0.5) * hbar / (m * omega)
  meanP2: number; // (n + 0.5) * m * hbar * omega
  deltaX: number;
  deltaP: number;
  uncertaintyProduct: number; // (n + 0.5) * hbar
  uncertaintyLowerBound: number; // hbar / 2
}

export interface HarmonicNumericalDiagnostics {
  dxMeters: number;
  normIntegral: number;
  normError: number;
  maxAbsPsi: number;
  detectedNodesMeters: number[];
  detectedNodeCount: number;
  numericalMeanX: number;
  numericalMeanX2: number;
  numericalMeanP2: number;
  classicalNormIntegral: number;
  allFinite: boolean;
}

export interface HarmonicOscillatorResult {
  params: HarmonicOscillatorParams;
  ordinaryFrequencyHz: number;
  oscillatorLengthMeters: number;
  energyJ: number;
  energyEv: number;
  groundEnergyJ: number;
  groundEnergyEv: number;
  levelSpacingJ: number;
  levelSpacingEv: number;
  turningPointMeters: number;
  analyticalExpectations: HarmonicExpectationValues;
  numericalDiagnostics: HarmonicNumericalDiagnostics;
  samples: HarmonicSamplePoint[];
  energySpectrum: HarmonicEnergyLevel[];
}

export function angularToOrdinaryFrequencyHz(omegaRadS: number): number {
  return omegaRadS / (2 * Math.PI);
}

export function ordinaryToAngularFrequencyRadS(freqHz: number): number {
  return 2 * Math.PI * freqHz;
}

export function validateHarmonicParams(p: HarmonicOscillatorParams): void {
  if (
    !Number.isInteger(p.quantumNumber) ||
    p.quantumNumber < 0 ||
    p.quantumNumber > MAX_SUPPORTED_HARMONIC_N
  ) {
    throw new Error(
      `Quantum number n must be an integer in [0, ${MAX_SUPPORTED_HARMONIC_N}] (received ${p.quantumNumber}).`
    );
  }
  if (!Number.isFinite(p.massKg) || p.massKg <= 0) {
    throw new Error(`Particle mass m must be finite and > 0 (received ${p.massKg}).`);
  }
  if (!Number.isFinite(p.angularFrequencyRadS) || p.angularFrequencyRadS <= 0) {
    throw new Error(
      `Angular frequency omega must be finite and > 0 (received ${p.angularFrequencyRadS}).`
    );
  }
  if (!Number.isFinite(p.xMaxMeters) || p.xMaxMeters <= 0) {
    throw new Error(`Spatial half-width xMaxMeters must be > 0 (received ${p.xMaxMeters}).`);
  }
  if (!Number.isInteger(p.gridSize) || p.gridSize < 64 || p.gridSize > 8192) {
    throw new Error(
      `gridSize must be an integer in [64, 8192] (received ${p.gridSize}).`
    );
  }
}

export function computeOscillatorLengthMeters(
  massKg: number,
  angularFrequencyRadS: number
): number {
  if (!Number.isFinite(massKg) || massKg <= 0) {
    throw new Error(`massKg must be > 0 (received ${massKg}).`);
  }
  if (!Number.isFinite(angularFrequencyRadS) || angularFrequencyRadS <= 0) {
    throw new Error(`angularFrequencyRadS must be > 0 (received ${angularFrequencyRadS}).`);
  }
  return Math.sqrt(HBAR_SI / (massKg * angularFrequencyRadS));
}

export function computeHarmonicPotentialJ(
  xMeters: number,
  massKg: number,
  angularFrequencyRadS: number
): number {
  return 0.5 * massKg * angularFrequencyRadS * angularFrequencyRadS * xMeters * xMeters;
}

export function computeHarmonicEnergyJ(
  n: number,
  angularFrequencyRadS: number
): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`Quantum number n must be an integer >= 0 (received ${n}).`);
  }
  if (!Number.isFinite(angularFrequencyRadS) || angularFrequencyRadS <= 0) {
    throw new Error(`angularFrequencyRadS must be > 0 (received ${angularFrequencyRadS}).`);
  }
  return HBAR_SI * angularFrequencyRadS * (n + 0.5);
}

export function computeClassicalTurningPointMeters(
  energyJ: number,
  massKg: number,
  angularFrequencyRadS: number
): number {
  if (energyJ <= 0 || massKg <= 0 || angularFrequencyRadS <= 0) return 0;
  return Math.sqrt((2 * energyJ) / (massKg * angularFrequencyRadS * angularFrequencyRadS));
}

/**
 * Evaluates the physicists' Hermite polynomial H_n(xi) via standard recurrence:
 * H_0(xi) = 1, H_1(xi) = 2*xi, H_{k+1}(xi) = 2*xi*H_k(xi) - 2*k*H_{k-1}(xi).
 */
export function evaluateHermitePolynomial(n: number, xi: number): number {
  if (!Number.isInteger(n) || n < 0 || n > MAX_SUPPORTED_HARMONIC_N) {
    throw new Error(`n must be an integer in [0, ${MAX_SUPPORTED_HARMONIC_N}].`);
  }
  if (!Number.isFinite(xi)) {
    throw new Error('xi must be finite.');
  }
  if (n === 0) return 1;
  if (n === 1) return 2 * xi;

  let hPrev = 1;
  let hCurr = 2 * xi;
  for (let k = 1; k < n; k++) {
    const hNext = 2 * xi * hCurr - 2 * k * hPrev;
    hPrev = hCurr;
    hCurr = hNext;
  }
  return hCurr;
}

/**
 * Evaluates the normalized stationary eigenfunction psi_n(x) [m^(-1/2)]
 * using the overflow-free normalized Hermite-Gaussian recurrence:
 *   phi_0(xi) = pi^(-1/4) * exp(-xi^2 / 2)
 *   phi_1(xi) = sqrt(2) * xi * phi_0(xi)
 *   phi_{k+1}(xi) = sqrt(2/(k+1)) * xi * phi_k(xi) - sqrt(k/(k+1)) * phi_{k-1}(xi)
 */
export function evaluateHarmonicWavefunction(
  xMeters: number,
  n: number,
  massKg: number,
  angularFrequencyRadS: number
): number {
  if (!Number.isFinite(xMeters)) {
    throw new Error('xMeters must be finite.');
  }
  const aHo = computeOscillatorLengthMeters(massKg, angularFrequencyRadS);
  const xi = xMeters / aHo;
  const invPiFourth = Math.pow(Math.PI, -0.25);
  const gauss = Math.exp(-0.5 * xi * xi);

  if (n === 0) {
    return (invPiFourth * gauss) / Math.sqrt(aHo);
  }
  let phiPrev = invPiFourth * gauss;
  let phiCurr = Math.SQRT2 * xi * phiPrev;
  if (n === 1) {
    return phiCurr / Math.sqrt(aHo);
  }

  for (let k = 1; k < n; k++) {
    const c1 = Math.sqrt(2 / (k + 1));
    const c2 = Math.sqrt(k / (k + 1));
    const phiNext = c1 * xi * phiCurr - c2 * phiPrev;
    phiPrev = phiCurr;
    phiCurr = phiNext;
  }

  return phiCurr / Math.sqrt(aHo);
}

/**
 * Exact cell-averaged classical time-sampled position density over [x - dx/2, x + dx/2].
 * Prevents integrable 1/sqrt(x_max^2 - x^2) turning-point singularities from yielding NaN/Inf.
 */
export function evaluateClassicalCellDensity(
  xCenterMeters: number,
  dxMeters: number,
  turningPointMeters: number
): number {
  if (turningPointMeters <= 0 || dxMeters <= 0) return 0;
  const left = Math.max(-turningPointMeters, xCenterMeters - 0.5 * dxMeters);
  const right = Math.min(turningPointMeters, xCenterMeters + 0.5 * dxMeters);
  if (right <= left) return 0;

  const u1 = Math.max(-1, Math.min(1, left / turningPointMeters));
  const u2 = Math.max(-1, Math.min(1, right / turningPointMeters));
  return (Math.asin(u2) - Math.asin(u1)) / (Math.PI * dxMeters);
}

export function computeAnalyticalExpectations(
  n: number,
  massKg: number,
  angularFrequencyRadS: number
): HarmonicExpectationValues {
  const halfN = n + 0.5;
  const meanX2 = (halfN * HBAR_SI) / (massKg * angularFrequencyRadS);
  const meanP2 = halfN * massKg * HBAR_SI * angularFrequencyRadS;
  const deltaX = Math.sqrt(meanX2);
  const deltaP = Math.sqrt(meanP2);

  return {
    meanX: 0,
    meanP: 0,
    meanX2,
    meanP2,
    deltaX,
    deltaP,
    uncertaintyProduct: deltaX * deltaP,
    uncertaintyLowerBound: 0.5 * HBAR_SI,
  };
}

/**
 * Detects interior spatial nodes (where psi changes sign) without counting
 * domain boundaries or near-zero asymptotic tail noise.
 */
export function detectInteriorNodes(
  xGrid: ReadonlyArray<number>,
  psiValues: ReadonlyArray<number>
): number[] {
  let maxAbs = 0;
  for (const v of psiValues) {
    if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
  }
  if (maxAbs === 0) return [];

  const amplitudeThreshold = maxAbs * 1e-6;
  const nodes: number[] = [];

  for (let i = 1; i < psiValues.length - 2; i++) {
    const v0 = psiValues[i];
    const v1 = psiValues[i + 1];

    // Ignore asymptotic zero-tails where both neighbors are essentially zero
    if (Math.abs(v0) < amplitudeThreshold && Math.abs(v1) < amplitudeThreshold) {
      continue;
    }

    if (v0 * v1 < 0) {
      const frac = Math.abs(v0) / (Math.abs(v0) + Math.abs(v1));
      nodes.push(xGrid[i] + frac * (xGrid[i + 1] - xGrid[i]));
    } else if (Math.abs(v0) < amplitudeThreshold && i > 1) {
      // Exact grid-point zero crossing
      const vPrev = psiValues[i - 1];
      if (vPrev * v1 < 0) {
        nodes.push(xGrid[i]);
      }
    }
  }

  return nodes;
}

/**
 * Computes the complete analytical & numerical-diagnostic state for the
 * 1D Quantum Harmonic Oscillator.
 */
export function solveHarmonicOscillator(
  params: HarmonicOscillatorParams,
  maxSpectrumN: number = 10
): HarmonicOscillatorResult {
  validateHarmonicParams(params);
  const { quantumNumber: n, massKg, angularFrequencyRadS: omega, xMaxMeters, gridSize } =
    params;

  const aHo = computeOscillatorLengthMeters(massKg, omega);
  const energyJ = computeHarmonicEnergyJ(n, omega);
  const groundEnergyJ = computeHarmonicEnergyJ(0, omega);
  const levelSpacingJ = HBAR_SI * omega;
  const turningPointMeters = computeClassicalTurningPointMeters(energyJ, massKg, omega);

  const dx = (2 * xMaxMeters) / (gridSize - 1);
  const samples: HarmonicSamplePoint[] = new Array(gridSize);
  const xArr: number[] = new Array(gridSize);
  const psiArr: number[] = new Array(gridSize);

  let allFinite = true;
  let maxAbsPsi = 0;

  for (let i = 0; i < gridSize; i++) {
    const x = -xMaxMeters + i * dx;
    const potJ = computeHarmonicPotentialJ(x, massKg, omega);
    const psi = evaluateHarmonicWavefunction(x, n, massKg, omega);
    const rho = psi * psi;
    const pCl = evaluateClassicalCellDensity(x, dx, turningPointMeters);

    if (!Number.isFinite(psi) || !Number.isFinite(rho) || !Number.isFinite(pCl)) {
      allFinite = false;
    }
    if (Math.abs(psi) > maxAbsPsi) maxAbsPsi = Math.abs(psi);

    xArr[i] = x;
    psiArr[i] = psi;
    samples[i] = {
      xMeters: x,
      xNm: x / NM_TO_METERS,
      xi: x / aHo,
      potentialJ: potJ,
      potentialEv: joulesToEv(potJ),
      psi,
      probabilityDensity: rho,
      classicalDensity: pCl,
    };
  }

  // Numerical trapezoidal integrations for independent verification
  let normIntegral = 0;
  let numericalMeanX = 0;
  let numericalMeanX2 = 0;
  let classicalNormIntegral = 0;
  let numericalMeanP2 = 0;

  for (let i = 0; i < gridSize - 1; i++) {
    const w = 0.5 * dx;
    const s0 = samples[i];
    const s1 = samples[i + 1];
    normIntegral += w * (s0.probabilityDensity + s1.probabilityDensity);
    numericalMeanX += w * (s0.xMeters * s0.probabilityDensity + s1.xMeters * s1.probabilityDensity);
    numericalMeanX2 +=
      w *
      (s0.xMeters * s0.xMeters * s0.probabilityDensity +
        s1.xMeters * s1.xMeters * s1.probabilityDensity);
    classicalNormIntegral += w * (s0.classicalDensity + s1.classicalDensity);
  }
  // Include endpoint classical cell density weights cleanly
  classicalNormIntegral = samples.reduce((acc, s) => acc + s.classicalDensity * dx, 0);

  // <p^2> = hbar^2 * integral (dpsi/dx)^2 dx via central finite differences
  for (let i = 1; i < gridSize - 1; i++) {
    const dPsiDx = (psiArr[i + 1] - psiArr[i - 1]) / (2 * dx);
    numericalMeanP2 += HBAR_SI * HBAR_SI * dPsiDx * dPsiDx * dx;
  }

  const detectedNodesMeters = detectInteriorNodes(xArr, psiArr);
  const analyticalExpectations = computeAnalyticalExpectations(n, massKg, omega);

  const spectrumCount = Math.max(n + 1, Math.min(MAX_SUPPORTED_HARMONIC_N + 1, maxSpectrumN));
  const energySpectrum: HarmonicEnergyLevel[] = [];
  for (let k = 0; k < spectrumCount; k++) {
    const ekJ = computeHarmonicEnergyJ(k, omega);
    energySpectrum.push({
      n: k,
      energyJ: ekJ,
      energyEv: joulesToEv(ekJ),
    });
  }

  return {
    params,
    ordinaryFrequencyHz: angularToOrdinaryFrequencyHz(omega),
    oscillatorLengthMeters: aHo,
    energyJ,
    energyEv: joulesToEv(energyJ),
    groundEnergyJ,
    groundEnergyEv: joulesToEv(groundEnergyJ),
    levelSpacingJ,
    levelSpacingEv: joulesToEv(levelSpacingJ),
    turningPointMeters,
    analyticalExpectations,
    numericalDiagnostics: {
      dxMeters: dx,
      normIntegral,
      normError: Math.abs(normIntegral - 1),
      maxAbsPsi,
      detectedNodesMeters,
      detectedNodeCount: detectedNodesMeters.length,
      numericalMeanX,
      numericalMeanX2,
      numericalMeanP2,
      classicalNormIntegral,
      allFinite,
    },
    samples,
    energySpectrum,
  };
}

export function createElectronHarmonicParams(
  n: number = 0,
  omegaRadS: number = 3.0e14, // ~0.197 eV level spacing, a_ho ~ 0.62 nm
  massMultiplierMe: number = 1.0,
  xMaxNm: number = 3.5,
  gridSize: number = 401
): HarmonicOscillatorParams {
  return {
    quantumNumber: n,
    massKg: massMultiplierMe * ELECTRON_MASS_KG,
    angularFrequencyRadS: omegaRadS,
    xMaxMeters: xMaxNm * NM_TO_METERS,
    gridSize,
  };
}
