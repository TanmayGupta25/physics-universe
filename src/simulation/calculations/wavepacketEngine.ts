import { fft1d, isPowerOfTwo } from './fft1d';
import {
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  HBAR_SI,
  NM_TO_METERS,
} from './quantumWell';

/**
 * 1D Non-Relativistic Time-Dependent Schrödinger Equation (TDSE) Solver
 * using Second-Order Strang Split-Operator Fourier Method:
 *
 *   exp(-i * H * dt / hbar) ~= exp(-i * V * dt / (2*hbar))
 *                            * exp(-i * T * dt / hbar)
 *                            * exp(-i * V * dt / (2*hbar))
 *
 * Internal Units: SI (m, kg, s, J).
 * Computational Domain: Periodic FFT grid on [-L/2, L/2).
 * Optional Absorbing Boundary: Smooth quartic Complex Absorbing Potential (CAP)
 * at domain edges to suppress periodic wrap-around, with absorbed probability tracked.
 */

export type WavepacketPotentialType = 'free' | 'barrier' | 'well';

export interface WavepacketParams {
  gridSize: number; // power of 2: 256, 512, 1024
  domainWidthMeters: number; // e.g. 16 nm
  dtSeconds: number; // e.g. 0.05e-15 s (0.05 fs)
  massKg: number; // m > 0
  x0Meters: number; // initial wavepacket center
  sigmaXMeters: number; // initial Gaussian spatial spread > 0
  k0PerMeter: number; // central wave number k0
  potentialType: WavepacketPotentialType;
  potentialStrengthJ: number; // V0 >= 0 (height for barrier, depth for well)
  potentialWidthMeters: number; // w > 0
  potentialCenterMeters: number; // xc
  useAbsorber: boolean;
}

export interface WavepacketDiagnostics {
  timeSeconds: number;
  stepCount: number;
  norm: number;
  initialNorm: number;
  normDrift: number;
  absorbedProbability: number;
  kineticExpectationJ: number;
  potentialExpectationJ: number;
  totalEnergyExpectationJ: number;
  initialEnergyExpectationJ: number;
  energyDriftRelative: number | null;
  centralKineticEnergyJ: number; // hbar^2 * k0^2 / (2*m)
  centralMomentumKgMps: number; // hbar * k0
  leftProbability: number;
  interactionProbability: number;
  rightProbability: number;
  scatteringPhase: 'n/a' | 'pre-interaction' | 'interacting' | 'separated';
  status: 'nominal' | 'unstable-halted';
  statusMessage?: string;
}

export interface WavepacketState {
  params: WavepacketParams;
  dxMeters: number;
  xGrid: Float64Array;
  kGrid: Float64Array;
  potentialJ: Float64Array;
  absorberW: Float64Array; // >= 0 CAP profile
  psiRe: Float64Array;
  psiIm: Float64Array;
  // Precomputed propagators for half-potential & full-kinetic steps
  halfPotCos: Float64Array;
  halfPotSin: Float64Array;
  halfAbsDecay: Float64Array;
  kinCos: Float64Array;
  kinSin: Float64Array;
  // Scratch buffers for FFT
  scratchRe: Float64Array;
  scratchIm: Float64Array;
  // Diagnostics
  timeSeconds: number;
  stepCount: number;
  initialNorm: number;
  initialEnergyExpectationJ: number;
  absorbedProbability: number;
  diagnostics: WavepacketDiagnostics;
}

export function validateWavepacketParams(p: WavepacketParams): void {
  if (!isPowerOfTwo(p.gridSize) || p.gridSize < 64 || p.gridSize > 4096) {
    throw new Error(`gridSize must be a power of 2 in [64, 4096] (got ${p.gridSize}).`);
  }
  if (!Number.isFinite(p.domainWidthMeters) || p.domainWidthMeters <= 0) {
    throw new Error(`domainWidthMeters must be > 0 (got ${p.domainWidthMeters}).`);
  }
  if (!Number.isFinite(p.dtSeconds) || p.dtSeconds <= 0) {
    throw new Error(`dtSeconds must be > 0 (got ${p.dtSeconds}).`);
  }
  if (!Number.isFinite(p.massKg) || p.massKg <= 0) {
    throw new Error(`massKg must be > 0 (got ${p.massKg}).`);
  }
  if (!Number.isFinite(p.sigmaXMeters) || p.sigmaXMeters <= 0) {
    throw new Error(`sigmaXMeters must be > 0 (got ${p.sigmaXMeters}).`);
  }
  if (!Number.isFinite(p.x0Meters) || !Number.isFinite(p.k0PerMeter)) {
    throw new Error('x0Meters and k0PerMeter must be finite.');
  }
  if (!Number.isFinite(p.potentialStrengthJ) || p.potentialStrengthJ < 0) {
    throw new Error(`potentialStrengthJ must be >= 0 (got ${p.potentialStrengthJ}).`);
  }
  if (!Number.isFinite(p.potentialWidthMeters) || p.potentialWidthMeters <= 0) {
    throw new Error(`potentialWidthMeters must be > 0 (got ${p.potentialWidthMeters}).`);
  }
  if (!Number.isFinite(p.potentialCenterMeters)) {
    throw new Error('potentialCenterMeters must be finite.');
  }
}

function computeNorm(psiRe: Float64Array, psiIm: Float64Array, dx: number): number {
  let sum = 0;
  for (let i = 0; i < psiRe.length; i++) {
    sum += psiRe[i] * psiRe[i] + psiIm[i] * psiIm[i];
  }
  return sum * dx;
}

function computeObservables(
  psiRe: Float64Array,
  psiIm: Float64Array,
  kGrid: Float64Array,
  potentialJ: Float64Array,
  xGrid: Float64Array,
  scratchRe: Float64Array,
  scratchIm: Float64Array,
  dx: number,
  params: WavepacketParams,
  timeSeconds: number,
  stepCount: number,
  initialNorm: number,
  initialEnergyExpectationJ: number,
  absorbedProbability: number
): WavepacketDiagnostics {
  const n = psiRe.length;
  let normSum = 0;
  let potSum = 0;

  const x1 = params.potentialCenterMeters - 0.5 * params.potentialWidthMeters;
  const x2 = params.potentialCenterMeters + 0.5 * params.potentialWidthMeters;
  let leftSum = 0;
  let midSum = 0;
  let rightSum = 0;

  for (let i = 0; i < n; i++) {
    const rho = psiRe[i] * psiRe[i] + psiIm[i] * psiIm[i];
    normSum += rho;
    potSum += rho * potentialJ[i];

    const x = xGrid[i];
    if (x < x1) leftSum += rho;
    else if (x <= x2) midSum += rho;
    else rightSum += rho;

    scratchRe[i] = psiRe[i];
    scratchIm[i] = psiIm[i];
  }

  const norm = normSum * dx;
  const potentialExpectationJ = potSum * dx;
  const leftProbability = leftSum * dx;
  const interactionProbability = midSum * dx;
  const rightProbability = rightSum * dx;

  // Kinetic energy expectation in momentum space:
  // <T> = sum_k |psi_tilde(k)|^2 * (hbar^2 * k^2 / (2*m)) * (dx / N)
  fft1d(scratchRe, scratchIm, false);
  let kinSum = 0;
  const normFactor = dx / n;
  const kinPrefactor = (HBAR_SI * HBAR_SI) / (2 * params.massKg);
  for (let i = 0; i < n; i++) {
    const mag2 = scratchRe[i] * scratchRe[i] + scratchIm[i] * scratchIm[i];
    kinSum += mag2 * (kinPrefactor * kGrid[i] * kGrid[i]);
  }
  const kineticExpectationJ = kinSum * normFactor;
  const totalEnergyExpectationJ = kineticExpectationJ + potentialExpectationJ;

  const centralMomentumKgMps = HBAR_SI * params.k0PerMeter;
  const centralKineticEnergyJ =
    (HBAR_SI * HBAR_SI * params.k0PerMeter * params.k0PerMeter) / (2 * params.massKg);

  const energyScale = Math.max(
    Math.abs(initialEnergyExpectationJ),
    centralKineticEnergyJ,
    1e-22
  );
  const energyDriftRelative =
    Math.abs(initialEnergyExpectationJ) > 1e-10 * energyScale
      ? (totalEnergyExpectationJ - initialEnergyExpectationJ) /
        Math.abs(initialEnergyExpectationJ)
      : null;

  let scatteringPhase: WavepacketDiagnostics['scatteringPhase'] = 'n/a';
  if (params.potentialType === 'barrier') {
    if (timeSeconds === 0) {
      scatteringPhase = 'pre-interaction';
    } else if (interactionProbability > 0.03) {
      scatteringPhase = 'interacting';
    } else if (
      rightProbability > 0.002 ||
      (leftProbability < 0.99 && absorbedProbability === 0)
    ) {
      scatteringPhase = 'separated';
    } else {
      scatteringPhase = 'pre-interaction';
    }
  }

  return {
    timeSeconds,
    stepCount,
    norm,
    initialNorm,
    normDrift: norm - initialNorm,
    absorbedProbability,
    kineticExpectationJ,
    potentialExpectationJ,
    totalEnergyExpectationJ,
    initialEnergyExpectationJ,
    energyDriftRelative,
    centralKineticEnergyJ,
    centralMomentumKgMps,
    leftProbability,
    interactionProbability,
    rightProbability,
    scatteringPhase,
    status: 'nominal',
  };
}

/**
 * Initializes a normalized Gaussian wavepacket on a 1D periodic FFT grid.
 */
export function createWavepacketSimulation(
  params: WavepacketParams
): WavepacketState {
  validateWavepacketParams(params);
  const n = params.gridSize;
  const L = params.domainWidthMeters;
  const dx = L / n;

  const xGrid = new Float64Array(n);
  const kGrid = new Float64Array(n);
  const potentialJ = new Float64Array(n);
  const absorberW = new Float64Array(n);
  const psiRe = new Float64Array(n);
  const psiIm = new Float64Array(n);
  const scratchRe = new Float64Array(n);
  const scratchIm = new Float64Array(n);

  const halfPotCos = new Float64Array(n);
  const halfPotSin = new Float64Array(n);
  const halfAbsDecay = new Float64Array(n);
  const kinCos = new Float64Array(n);
  const kinSin = new Float64Array(n);

  const x1 = params.potentialCenterMeters - 0.5 * params.potentialWidthMeters;
  const x2 = params.potentialCenterMeters + 0.5 * params.potentialWidthMeters;
  const capWidth = 0.12 * L; // 12% edge sponge on each side when absorber enabled
  const capEdge = 0.5 * L - capWidth;
  // CAP strength tuned for smooth attenuation without reflections
  const capMaxJ = 3.5 * ELEMENTARY_CHARGE_C;

  for (let i = 0; i < n; i++) {
    const x = -0.5 * L + i * dx;
    xGrid[i] = x;

    // FFT momentum frequencies
    const freqIdx = i < n / 2 ? i : i - n;
    const k = (2 * Math.PI * freqIdx) / L;
    kGrid[i] = k;

    // Potential energy V(x)
    let v = 0;
    if (params.potentialType === 'barrier' && x >= x1 && x <= x2) {
      v = params.potentialStrengthJ;
    } else if (params.potentialType === 'well' && x >= x1 && x <= x2) {
      v = -params.potentialStrengthJ;
    }
    potentialJ[i] = v;

    // Complex Absorbing Potential W(x) >= 0 near domain boundaries
    let w = 0;
    if (params.useAbsorber && Math.abs(x) > capEdge) {
      const s = (Math.abs(x) - capEdge) / capWidth;
      w = capMaxJ * s * s * s * s; // smooth quartic ramp
    }
    absorberW[i] = w;

    // Initial Gaussian wavepacket
    const dx0 = x - params.x0Meters;
    const env = Math.exp(-(dx0 * dx0) / (4 * params.sigmaXMeters * params.sigmaXMeters));
    const phase = params.k0PerMeter * dx0;
    psiRe[i] = env * Math.cos(phase);
    psiIm[i] = env * Math.sin(phase);

    // Precompute split-operator propagators
    const halfPotAngle = -(v * params.dtSeconds) / (2 * HBAR_SI);
    halfPotCos[i] = Math.cos(halfPotAngle);
    halfPotSin[i] = Math.sin(halfPotAngle);
    halfAbsDecay[i] = w > 0 ? Math.exp(-(w * params.dtSeconds) / (2 * HBAR_SI)) : 1;

    const kinAngle = -((HBAR_SI * k * k) / (2 * params.massKg)) * params.dtSeconds;
    kinCos[i] = Math.cos(kinAngle);
    kinSin[i] = Math.sin(kinAngle);
  }

  // Normalize initial wavefunction over computational domain
  const rawNorm = computeNorm(psiRe, psiIm, dx);
  if (rawNorm <= 0 || !Number.isFinite(rawNorm)) {
    throw new Error('Initial wavepacket has zero or non-finite norm.');
  }
  const invSqrtNorm = 1 / Math.sqrt(rawNorm);
  for (let i = 0; i < n; i++) {
    psiRe[i] *= invSqrtNorm;
    psiIm[i] *= invSqrtNorm;
  }

  const initialNorm = computeNorm(psiRe, psiIm, dx);
  const initialDiag = computeObservables(
    psiRe,
    psiIm,
    kGrid,
    potentialJ,
    xGrid,
    scratchRe,
    scratchIm,
    dx,
    params,
    0,
    0,
    initialNorm,
    0,
    0
  );
  initialDiag.initialEnergyExpectationJ = initialDiag.totalEnergyExpectationJ;
  initialDiag.energyDriftRelative = 0;

  return {
    params,
    dxMeters: dx,
    xGrid,
    kGrid,
    potentialJ,
    absorberW,
    psiRe,
    psiIm,
    halfPotCos,
    halfPotSin,
    halfAbsDecay,
    kinCos,
    kinSin,
    scratchRe,
    scratchIm,
    timeSeconds: 0,
    stepCount: 0,
    initialNorm,
    initialEnergyExpectationJ: initialDiag.totalEnergyExpectationJ,
    absorbedProbability: 0,
    diagnostics: initialDiag,
  };
}

function applyHalfPotentialStep(state: WavepacketState): number {
  const { psiRe, psiIm, halfPotCos, halfPotSin, halfAbsDecay, dxMeters } = state;
  let removedSum = 0;

  for (let i = 0; i < psiRe.length; i++) {
    const r = psiRe[i];
    const im = psiIm[i];
    const rhoBefore = r * r + im * im;

    const c = halfPotCos[i];
    const s = halfPotSin[i];
    const decay = halfAbsDecay[i];

    const nr = (r * c - im * s) * decay;
    const nim = (r * s + im * c) * decay;
    psiRe[i] = nr;
    psiIm[i] = nim;

    if (decay < 1) {
      removedSum += Math.max(0, rhoBefore - (nr * nr + nim * nim));
    }
  }
  return removedSum * dxMeters;
}

/**
 * Advances the TDSE state by `steps` Strang-splitting timesteps.
 * Mutates buffers in-place for allocation-free 60fps performance, while
 * preserving the previous valid state if any non-finite value occurs.
 */
export function stepWavepacket(
  state: WavepacketState,
  steps: number = 1
): WavepacketState {
  if (state.diagnostics.status === 'unstable-halted') {
    return state;
  }

  const safeSteps = Math.max(1, Math.round(steps));
  const n = state.psiRe.length;

  for (let s = 0; s < safeSteps; s++) {
    // Snapshot in case of non-finite instability
    const backupRe = new Float64Array(state.psiRe);
    const backupIm = new Float64Array(state.psiIm);

    const abs1 = applyHalfPotentialStep(state);

    // Forward FFT -> kinetic phase -> Inverse FFT
    fft1d(state.psiRe, state.psiIm, false);
    for (let i = 0; i < n; i++) {
      const r = state.psiRe[i];
      const im = state.psiIm[i];
      const kc = state.kinCos[i];
      const ks = state.kinSin[i];
      state.psiRe[i] = r * kc - im * ks;
      state.psiIm[i] = r * ks + im * kc;
    }
    fft1d(state.psiRe, state.psiIm, true);

    const abs2 = applyHalfPotentialStep(state);

    // Check numerical finiteness
    let isValid = true;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(state.psiRe[i]) || !Number.isFinite(state.psiIm[i])) {
        isValid = false;
        break;
      }
    }

    if (!isValid) {
      state.psiRe.set(backupRe);
      state.psiIm.set(backupIm);
      state.diagnostics = {
        ...state.diagnostics,
        status: 'unstable-halted',
        statusMessage: 'Non-finite wavefunction detected; halted and preserved last valid state.',
      };
      return state;
    }

    state.absorbedProbability += abs1 + abs2;
    state.timeSeconds += state.params.dtSeconds;
    state.stepCount += 1;
  }

  state.diagnostics = computeObservables(
    state.psiRe,
    state.psiIm,
    state.kGrid,
    state.potentialJ,
    state.xGrid,
    state.scratchRe,
    state.scratchIm,
    state.dxMeters,
    state.params,
    state.timeSeconds,
    state.stepCount,
    state.initialNorm,
    state.initialEnergyExpectationJ,
    state.absorbedProbability
  );

  return state;
}

/**
 * Exact analytical probability density |psi(x, t)|^2 for a free Gaussian wavepacket
 * evolving in 1D from (x0, sigma0, k0) at time t.
 */
export function computeAnalyticalFreeGaussianDensity(
  xMeters: number,
  timeSeconds: number,
  x0Meters: number,
  sigma0Meters: number,
  k0PerMeter: number,
  massKg: number
): number {
  const spreadFactor = Math.sqrt(
    1 + ((HBAR_SI * timeSeconds) / (2 * massKg * sigma0Meters * sigma0Meters)) ** 2
  );
  const sigmaT = sigma0Meters * spreadFactor;
  const xCenterT = x0Meters + ((HBAR_SI * k0PerMeter) / massKg) * timeSeconds;
  const dx = xMeters - xCenterT;
  return (1 / (Math.sqrt(2 * Math.PI) * sigmaT)) * Math.exp(-(dx * dx) / (2 * sigmaT * sigmaT));
}

export function createDefaultWavepacketParams(
  overrides: Partial<WavepacketParams> = {}
): WavepacketParams {
  const k0From2Ev = Math.sqrt(2 * ELECTRON_MASS_KG * 2.0 * ELEMENTARY_CHARGE_C) / HBAR_SI;
  return {
    gridSize: 512,
    domainWidthMeters: 16 * NM_TO_METERS,
    dtSeconds: 0.05e-15, // 0.05 fs
    massKg: ELECTRON_MASS_KG,
    x0Meters: -3.5 * NM_TO_METERS,
    sigmaXMeters: 0.45 * NM_TO_METERS,
    k0PerMeter: k0From2Ev,
    potentialType: 'barrier',
    potentialStrengthJ: 2.4 * ELEMENTARY_CHARGE_C,
    potentialWidthMeters: 0.6 * NM_TO_METERS,
    potentialCenterMeters: 0.5 * NM_TO_METERS,
    useAbsorber: true,
    ...overrides,
  };
}
