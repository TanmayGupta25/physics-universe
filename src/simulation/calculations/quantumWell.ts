/**
 * Exact Analytical Quantum Mechanics Model:
 * Particle in a One-Dimensional Infinite Potential Well (0 < x < L).
 *
 * Internal Unit Convention: SI Units (m, kg, s, J), with helper conversions to nm and eV.
 *
 * All wavefunctions, energy eigenvalues, and interval probabilities are computed
 * directly from the exact stationary-state analytical solutions of the
 * time-independent Schrödinger equation.
 */

export const HBAR_SI = 1.054571817e-34; // J·s (exact CODATA)
export const ELECTRON_MASS_KG = 9.1093837015e-31; // kg
export const ELEMENTARY_CHARGE_C = 1.602176634e-19; // C (1 eV in Joules)
export const NM_TO_METERS = 1e-9;

export interface QuantumWellSamplePoint {
  xMeters: number;
  xNm: number;
  psi: number; // stationary-state real wavefunction psi_n(x) [m^(-1/2)]
  psiTimeReal: number; // Re[psi_n(x) * exp(-i * phase)] = psi_n(x) * cos(phase)
  probabilityDensity: number; // |psi_n(x)|^2 [m^(-1)]
}

export interface EnergyLevelInfo {
  n: number;
  energyJ: number;
  energyEv: number;
  ratioToGround: number; // n^2
}

export interface IntervalProbabilityResult {
  valid: boolean;
  error?: string;
  aMeters: number;
  bMeters: number;
  probability: number; // in [0, 1]
  percentage: number; // in [0, 100]
}

export function validateQuantumParameters(
  n: number,
  massKg: number,
  widthMeters: number
): void {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`Quantum number n must be an integer >= 1 (received ${n}).`);
  }
  if (!Number.isFinite(massKg) || massKg <= 0) {
    throw new Error(`Particle mass must be a finite positive number (received ${massKg}).`);
  }
  if (!Number.isFinite(widthMeters) || widthMeters <= 0) {
    throw new Error(`Well width L must be a finite positive number (received ${widthMeters}).`);
  }
}

/**
 * Exact energy eigenvalue:
 * E_n = (n^2 * pi^2 * hbar^2) / (2 * m * L^2)
 */
export function computeInfiniteWellEnergyJ(
  n: number,
  massKg: number,
  widthMeters: number
): number {
  validateQuantumParameters(n, massKg, widthMeters);
  const numerator = n * n * Math.PI * Math.PI * HBAR_SI * HBAR_SI;
  const denominator = 2 * massKg * widthMeters * widthMeters;
  return numerator / denominator;
}

export function joulesToEv(energyJ: number): number {
  if (!Number.isFinite(energyJ)) return 0;
  return energyJ / ELEMENTARY_CHARGE_C;
}

/**
 * Exact normalized stationary-state wavefunction:
 * psi_n(x) = sqrt(2/L) * sin(n * pi * x / L) for 0 < x < L, and 0 otherwise.
 * Units: m^(-1/2).
 */
export function computeWavefunction(
  xMeters: number,
  n: number,
  widthMeters: number
): number {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`Quantum number n must be an integer >= 1 (received ${n}).`);
  }
  if (!Number.isFinite(widthMeters) || widthMeters <= 0) {
    throw new Error(`Well width L must be > 0 (received ${widthMeters}).`);
  }
  if (!Number.isFinite(xMeters) || xMeters <= 0 || xMeters >= widthMeters) {
    return 0;
  }
  const amplitude = Math.sqrt(2 / widthMeters);
  return amplitude * Math.sin((n * Math.PI * xMeters) / widthMeters);
}

/**
 * Exact probability density:
 * rho_n(x) = |psi_n(x)|^2 [units: m^(-1)].
 */
export function computeProbabilityDensity(
  xMeters: number,
  n: number,
  widthMeters: number
): number {
  const psi = computeWavefunction(xMeters, n, widthMeters);
  return psi * psi;
}

/**
 * Exact analytical probability of finding the particle in [a, b]:
 * P(a <= x <= b) = (b - a)/L - [sin(2*n*pi*b/L) - sin(2*n*pi*a/L)] / (2*n*pi)
 */
export function computeIntervalProbability(
  aMeters: number,
  bMeters: number,
  n: number,
  widthMeters: number
): IntervalProbabilityResult {
  if (!Number.isInteger(n) || n < 1) {
    return {
      valid: false,
      error: 'Quantum number n must be an integer >= 1.',
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }
  if (!Number.isFinite(widthMeters) || widthMeters <= 0) {
    return {
      valid: false,
      error: 'Box width L must be positive.',
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }
  if (!Number.isFinite(aMeters) || !Number.isFinite(bMeters)) {
    return {
      valid: false,
      error: 'Interval endpoints a and b must be finite numbers.',
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }
  if (aMeters < 0 || bMeters > widthMeters) {
    return {
      valid: false,
      error: `Interval [${(aMeters / NM_TO_METERS).toFixed(3)}, ${(bMeters / NM_TO_METERS).toFixed(3)}] nm lies outside the well [0, ${(widthMeters / NM_TO_METERS).toFixed(3)}] nm.`,
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }
  if (aMeters > bMeters) {
    return {
      valid: false,
      error: 'Lower bound a must be less than or equal to upper bound b.',
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }
  if (aMeters === bMeters) {
    return {
      valid: true,
      aMeters,
      bMeters,
      probability: 0,
      percentage: 0,
    };
  }

  const twoNPi = 2 * n * Math.PI;
  const term1 = (bMeters - aMeters) / widthMeters;
  const term2 =
    (Math.sin((twoNPi * bMeters) / widthMeters) -
      Math.sin((twoNPi * aMeters) / widthMeters)) /
    twoNPi;

  const rawProb = term1 - term2;
  // Clamp negligible floating-point rounding outside [0, 1]
  const probability = Math.min(1, Math.max(0, rawProb));

  return {
    valid: true,
    aMeters,
    bMeters,
    probability,
    percentage: probability * 100,
  };
}

/**
 * Computes interior nodes (where psi_n(x) = 0 for 0 < x < L) and antinode positions.
 */
export function computeNodesAndAntinodes(
  n: number,
  widthMeters: number
): {
  interiorNodesMeters: number[];
  antinodesMeters: number[];
} {
  if (!Number.isInteger(n) || n < 1 || !Number.isFinite(widthMeters) || widthMeters <= 0) {
    return { interiorNodesMeters: [], antinodesMeters: [] };
  }

  const interiorNodesMeters: number[] = [];
  for (let k = 1; k < n; k++) {
    interiorNodesMeters.push((k * widthMeters) / n);
  }

  const antinodesMeters: number[] = [];
  for (let k = 0; k < n; k++) {
    antinodesMeters.push(((k + 0.5) * widthMeters) / n);
  }

  return { interiorNodesMeters, antinodesMeters };
}

/**
 * Samples the wavefunction and probability density across [0, L].
 */
export function sampleWavefunctionProfile(
  n: number,
  widthMeters: number,
  numPoints: number = 240,
  phaseRadians: number = 0
): QuantumWellSamplePoint[] {
  if (!Number.isInteger(n) || n < 1 || !Number.isFinite(widthMeters) || widthMeters <= 0) {
    return [];
  }
  const safeCount = Math.max(16, Math.round(numPoints));
  const cosPhase = Math.cos(phaseRadians);
  const points: QuantumWellSamplePoint[] = [];

  for (let i = 0; i <= safeCount; i++) {
    const x = (i / safeCount) * widthMeters;
    const psi = i === 0 || i === safeCount ? 0 : computeWavefunction(x, n, widthMeters);
    points.push({
      xMeters: x,
      xNm: x / NM_TO_METERS,
      psi,
      psiTimeReal: psi * cosPhase,
      probabilityDensity: psi * psi,
    });
  }

  return points;
}

/**
 * Computes energy eigenvalues for n = 1..maxN.
 */
export function computeEnergySpectrum(
  maxN: number,
  massKg: number,
  widthMeters: number
): EnergyLevelInfo[] {
  const safeMax = Math.max(1, Math.min(20, Math.round(maxN)));
  const levels: EnergyLevelInfo[] = [];

  for (let n = 1; n <= safeMax; n++) {
    const energyJ = computeInfiniteWellEnergyJ(n, massKg, widthMeters);
    levels.push({
      n,
      energyJ,
      energyEv: joulesToEv(energyJ),
      ratioToGround: n * n,
    });
  }

  return levels;
}
