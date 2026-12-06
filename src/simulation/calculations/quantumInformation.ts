import { createSeededRng } from './doubleSlit';

/**
 * Pure Single-Qubit Quantum Information Engine.
 *
 * Covers:
 * - Complex arithmetic
 * - Pure qubit state normalization, validation, inner products & global-phase equivalence
 * - Bloch sphere Cartesian & spherical parameterization
 * - Single-qubit unitary gate matrices (I, X, Y, Z, H, S, T, Rx, Ry, Rz) + unitarity check
 * - Ordered quantum circuit evaluation (gates + non-unitary measurement)
 * - Computational-basis measurement probabilities & reproducible sampling
 */

export interface Complex {
  re: number;
  im: number;
}

export interface QubitState {
  alpha: Complex;
  beta: Complex;
}

export interface BlochVector {
  rx: number;
  ry: number;
  rz: number;
  magnitude: number;
  thetaRad: number; // in [0, pi]
  phiRad: number; // in [0, 2*pi)
}

export type GateId = 'I' | 'X' | 'Y' | 'Z' | 'H' | 'S' | 'T' | 'RX' | 'RY' | 'RZ';

export type GateMatrix2x2 = [
  [Complex, Complex],
  [Complex, Complex],
];

export type BasisPresetId = '0' | '1' | '+' | '-' | '+i' | '-i';

export type CircuitStep =
  | { id: string; type: 'gate'; gateId: GateId; angleRad?: number }
  | { id: string; type: 'measure' };

export interface CircuitStepTrace {
  stepIndex: number;
  label: string;
  stateAfter: QubitState;
  blochAfter: BlochVector;
  p0: number;
  p1: number;
  measuredOutcome?: 0 | 1;
}

export interface MeasurementSamplingResult {
  p0: number;
  p1: number;
  shots: number;
  counts0: number;
  counts1: number;
  freq0: number;
  freq1: number;
  diff0: number;
  diff1: number;
  outcomes: ReadonlyArray<0 | 1>;
}

const VALID_GATES = new Set<GateId>([
  'I',
  'X',
  'Y',
  'Z',
  'H',
  'S',
  'T',
  'RX',
  'RY',
  'RZ',
]);

/* ---------- Complex Arithmetic ---------- */

export function complex(re: number, im: number = 0): Complex {
  if (!Number.isFinite(re) || !Number.isFinite(im)) {
    throw new Error(`Complex components must be finite (got ${re}, ${im}).`);
  }
  return { re, im };
}

export function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cConj(a: Complex): Complex {
  return { re: a.re, im: -a.im };
}

export function cAbs2(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

export function cAbs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

export function cPhase(a: Complex): number {
  return Math.atan2(a.im, a.re);
}

export function cExpI(thetaRad: number): Complex {
  if (!Number.isFinite(thetaRad)) {
    throw new Error(`Phase angle must be finite (got ${thetaRad}).`);
  }
  return { re: Math.cos(thetaRad), im: Math.sin(thetaRad) };
}

export function cNormalize(a: Complex): Complex {
  const mag = cAbs(a);
  if (mag <= 1e-15 || !Number.isFinite(mag)) {
    throw new Error('Cannot normalize zero or non-finite complex number.');
  }
  return { re: a.re / mag, im: a.im / mag };
}

/* ---------- Qubit States & Validation ---------- */

export function stateNormSquared(state: QubitState): number {
  return cAbs2(state.alpha) + cAbs2(state.beta);
}

export function validateQubitState(
  state: QubitState,
  tolerance: number = 1e-6
): void {
  if (
    !Number.isFinite(state.alpha.re) ||
    !Number.isFinite(state.alpha.im) ||
    !Number.isFinite(state.beta.re) ||
    !Number.isFinite(state.beta.im)
  ) {
    throw new Error('Qubit amplitudes must be finite complex numbers.');
  }
  const norm2 = stateNormSquared(state);
  if (Math.abs(norm2 - 1) > tolerance) {
    throw new Error(
      `Qubit state is not normalized (|alpha|^2 + |beta|^2 = ${norm2.toFixed(6)}).`
    );
  }
}

export function normalizeQubitState(alpha: Complex, beta: Complex): QubitState {
  if (
    !Number.isFinite(alpha.re) ||
    !Number.isFinite(alpha.im) ||
    !Number.isFinite(beta.re) ||
    !Number.isFinite(beta.im)
  ) {
    throw new Error('Cannot normalize non-finite qubit amplitudes.');
  }
  const norm2 = cAbs2(alpha) + cAbs2(beta);
  if (norm2 <= 1e-24 || !Number.isFinite(norm2)) {
    throw new Error('Cannot normalize zero-norm qubit state.');
  }
  const invNorm = 1 / Math.sqrt(norm2);
  return {
    alpha: { re: alpha.re * invNorm, im: alpha.im * invNorm },
    beta: { re: beta.re * invNorm, im: beta.im * invNorm },
  };
}

export function createBasisPresetState(preset: BasisPresetId): QubitState {
  const invSqrt2 = Math.SQRT1_2;
  switch (preset) {
    case '0':
      return { alpha: { re: 1, im: 0 }, beta: { re: 0, im: 0 } };
    case '1':
      return { alpha: { re: 0, im: 0 }, beta: { re: 1, im: 0 } };
    case '+':
      return { alpha: { re: invSqrt2, im: 0 }, beta: { re: invSqrt2, im: 0 } };
    case '-':
      return { alpha: { re: invSqrt2, im: 0 }, beta: { re: -invSqrt2, im: 0 } };
    case '+i':
      return { alpha: { re: invSqrt2, im: 0 }, beta: { re: 0, im: invSqrt2 } };
    case '-i':
      return { alpha: { re: invSqrt2, im: 0 }, beta: { re: 0, im: -invSqrt2 } };
  }
}

export function createQubitFromAngles(
  thetaRad: number,
  phiRad: number,
  globalPhaseRad: number = 0
): QubitState {
  if (
    !Number.isFinite(thetaRad) ||
    !Number.isFinite(phiRad) ||
    !Number.isFinite(globalPhaseRad)
  ) {
    throw new Error('Bloch angles theta, phi, and global phase must be finite.');
  }
  const halfTheta = 0.5 * thetaRad;
  const gPhase = cExpI(globalPhaseRad);
  const alpha = cMul(gPhase, { re: Math.cos(halfTheta), im: 0 });
  const beta = cMul(gPhase, {
    re: Math.sin(halfTheta) * Math.cos(phiRad),
    im: Math.sin(halfTheta) * Math.sin(phiRad),
  });
  return normalizeQubitState(alpha, beta);
}

/**
 * Inner product <psi1 | psi2> = alpha1* * alpha2 + beta1* * beta2.
 */
export function innerProduct(psi1: QubitState, psi2: QubitState): Complex {
  return cAdd(cMul(cConj(psi1.alpha), psi2.alpha), cMul(cConj(psi1.beta), psi2.beta));
}

/**
 * Checks physical equivalence of two normalized pure states up to global phase:
 * |<psi1 | psi2>| = 1.
 */
export function areStatesEquivalentUpToGlobalPhase(
  psi1: QubitState,
  psi2: QubitState,
  tolerance: number = 1e-6
): boolean {
  validateQubitState(psi1, 1e-4);
  validateQubitState(psi2, 1e-4);
  const overlapMag = cAbs(innerProduct(psi1, psi2));
  return Math.abs(overlapMag - 1) <= tolerance;
}

/* ---------- Bloch Vector ---------- */

export function stateToBlochVector(state: QubitState): BlochVector {
  validateQubitState(state, 1e-4);
  const alphaStarBeta = cMul(cConj(state.alpha), state.beta);
  const rx = 2 * alphaStarBeta.re;
  const ry = 2 * alphaStarBeta.im;
  const rz = cAbs2(state.alpha) - cAbs2(state.beta);
  const magnitude = Math.hypot(rx, ry, rz);

  const clampedRz = Math.max(-1, Math.min(1, rz));
  const thetaRad = Math.acos(clampedRz);
  let phiRad = Math.atan2(ry, rx);
  if (phiRad < 0) phiRad += 2 * Math.PI;
  if (Math.hypot(rx, ry) < 1e-12) phiRad = 0;

  return { rx, ry, rz, magnitude, thetaRad, phiRad };
}

/* ---------- Quantum Gates & Unitarity ---------- */

export function createGateMatrix(
  gateId: GateId,
  angleRad: number = Math.PI / 2
): GateMatrix2x2 {
  if (!VALID_GATES.has(gateId)) {
    throw new Error(`Unsupported quantum gate: ${String(gateId)}`);
  }
  if (!Number.isFinite(angleRad)) {
    throw new Error(`Gate rotation angle must be finite (got ${angleRad}).`);
  }

  const zero: Complex = { re: 0, im: 0 };
  const one: Complex = { re: 1, im: 0 };
  const negOne: Complex = { re: -1, im: 0 };
  const iPos: Complex = { re: 0, im: 1 };
  const iNeg: Complex = { re: 0, im: -1 };
  const invSqrt2 = Math.SQRT1_2;

  switch (gateId) {
    case 'I':
      return [
        [one, zero],
        [zero, one],
      ];
    case 'X':
      return [
        [zero, one],
        [one, zero],
      ];
    case 'Y':
      return [
        [zero, iNeg],
        [iPos, zero],
      ];
    case 'Z':
      return [
        [one, zero],
        [zero, negOne],
      ];
    case 'H':
      return [
        [
          { re: invSqrt2, im: 0 },
          { re: invSqrt2, im: 0 },
        ],
        [
          { re: invSqrt2, im: 0 },
          { re: -invSqrt2, im: 0 },
        ],
      ];
    case 'S':
      return [
        [one, zero],
        [zero, iPos],
      ];
    case 'T':
      return [
        [one, zero],
        [zero, cExpI(Math.PI / 4)],
      ];
    case 'RX': {
      const c = Math.cos(0.5 * angleRad);
      const s = Math.sin(0.5 * angleRad);
      return [
        [
          { re: c, im: 0 },
          { re: 0, im: -s },
        ],
        [
          { re: 0, im: -s },
          { re: c, im: 0 },
        ],
      ];
    }
    case 'RY': {
      const c = Math.cos(0.5 * angleRad);
      const s = Math.sin(0.5 * angleRad);
      return [
        [
          { re: c, im: 0 },
          { re: -s, im: 0 },
        ],
        [
          { re: s, im: 0 },
          { re: c, im: 0 },
        ],
      ];
    }
    case 'RZ': {
      return [
        [cExpI(-0.5 * angleRad), zero],
        [zero, cExpI(0.5 * angleRad)],
      ];
    }
  }
}

/**
 * Computes Frobenius norm || U^dagger * U - I ||_F.
 */
export function computeUnitarityError(matrix: GateMatrix2x2): number {
  const [[u00, u01], [u10, u11]] = matrix;
  // (U^\dagger U)_{ab} = sum_k u_{ka}^* u_{kb}
  const p00 = cAdd(cMul(cConj(u00), u00), cMul(cConj(u10), u10));
  const p01 = cAdd(cMul(cConj(u00), u01), cMul(cConj(u10), u11));
  const p10 = cAdd(cMul(cConj(u01), u00), cMul(cConj(u11), u10));
  const p11 = cAdd(cMul(cConj(u01), u01), cMul(cConj(u11), u11));

  const d00 = cSub(p00, { re: 1, im: 0 });
  const d11 = cSub(p11, { re: 1, im: 0 });

  return Math.sqrt(cAbs2(d00) + cAbs2(p01) + cAbs2(p10) + cAbs2(d11));
}

export function applyMatrixToState(
  state: QubitState,
  matrix: GateMatrix2x2
): { state: QubitState; unitarityError: number; normSquaredAfter: number } {
  validateQubitState(state, 1e-4);
  const unitarityError = computeUnitarityError(matrix);
  if (unitarityError > 1e-6) {
    throw new Error(`Gate matrix failed unitarity check (error = ${unitarityError}).`);
  }

  const [[u00, u01], [u10, u11]] = matrix;
  const alpha = cAdd(cMul(u00, state.alpha), cMul(u01, state.beta));
  const beta = cAdd(cMul(u10, state.alpha), cMul(u11, state.beta));
  const next = { alpha, beta };
  const normSquaredAfter = stateNormSquared(next);
  validateQubitState(next, 1e-5);

  return { state: next, unitarityError, normSquaredAfter };
}

export function applyGateToState(
  state: QubitState,
  gateId: GateId,
  angleRad: number = Math.PI / 2
): {
  state: QubitState;
  matrix: GateMatrix2x2;
  unitarityError: number;
  normSquaredAfter: number;
} {
  const matrix = createGateMatrix(gateId, angleRad);
  const res = applyMatrixToState(state, matrix);
  return { ...res, matrix };
}

/* ---------- Measurement & Sampling ---------- */

export function computeMeasurementProbabilities(state: QubitState): {
  p0: number;
  p1: number;
} {
  validateQubitState(state, 1e-4);
  const raw0 = cAbs2(state.alpha);
  const raw1 = cAbs2(state.beta);
  const sum = raw0 + raw1;
  const p0 = Math.min(1, Math.max(0, raw0 / sum));
  const p1 = Math.min(1, Math.max(0, raw1 / sum));
  return { p0, p1 };
}

export function collapseStateToBasis(outcome: 0 | 1): QubitState {
  return createBasisPresetState(outcome === 0 ? '0' : '1');
}

export function sampleMeasurements(
  state: QubitState,
  shots: number,
  seed: number = 1337
): MeasurementSamplingResult {
  if (!Number.isInteger(shots) || shots < 1 || shots > 100000) {
    throw new Error(`shots must be an integer in [1, 100000] (received ${shots}).`);
  }
  const { p0, p1 } = computeMeasurementProbabilities(state);
  const rng = createSeededRng(seed);
  const outcomes: Array<0 | 1> = new Array(shots);
  let counts0 = 0;

  for (let i = 0; i < shots; i++) {
    const bit: 0 | 1 = rng() < p0 ? 0 : 1;
    outcomes[i] = bit;
    if (bit === 0) counts0++;
  }

  const counts1 = shots - counts0;
  const freq0 = counts0 / shots;
  const freq1 = counts1 / shots;

  return {
    p0,
    p1,
    shots,
    counts0,
    counts1,
    freq0,
    freq1,
    diff0: freq0 - p0,
    diff1: freq1 - p1,
    outcomes,
  };
}

/* ---------- Quantum Circuit Evaluation ---------- */

export function formatGateLabel(gateId: GateId, angleRad?: number): string {
  if (gateId === 'RX' || gateId === 'RY' || gateId === 'RZ') {
    const deg = (((angleRad ?? Math.PI / 2) * 180) / Math.PI).toFixed(0);
    return `${gateId}(${deg}°)`;
  }
  return gateId;
}

/**
 * Evaluates an ordered single-qubit circuit: U_N ... U_2 U_1 |psi_initial>.
 * Measurement steps are non-unitary: if `collapseOnMeasure` is true, outcomes
 * are sampled using `seed`; otherwise pre-measurement probabilities are recorded
 * without pretending measurement is a unitary matrix.
 */
export function evaluateCircuit(
  initialState: QubitState,
  steps: ReadonlyArray<CircuitStep>,
  options: { collapseOnMeasure?: boolean; seed?: number } = {}
): {
  finalState: QubitState;
  finalBloch: BlochVector;
  finalProbabilities: { p0: number; p1: number };
  trace: CircuitStepTrace[];
} {
  validateQubitState(initialState, 1e-4);
  if (!Array.isArray(steps)) {
    throw new Error('Circuit steps must be an array.');
  }

  const rng = createSeededRng(options.seed ?? 2026);
  const collapseOnMeasure = Boolean(options.collapseOnMeasure);
  let current = initialState;
  const trace: CircuitStepTrace[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (!step || typeof step !== 'object') {
      throw new Error(`Malformed circuit step at index ${i}.`);
    }

    if (step.type === 'gate') {
      const applied = applyGateToState(current, step.gateId, step.angleRad);
      current = applied.state;
      const blochAfter = stateToBlochVector(current);
      const { p0, p1 } = computeMeasurementProbabilities(current);
      trace.push({
        stepIndex: i,
        label: formatGateLabel(step.gateId, step.angleRad),
        stateAfter: current,
        blochAfter,
        p0,
        p1,
      });
    } else if (step.type === 'measure') {
      const { p0, p1 } = computeMeasurementProbabilities(current);
      let measuredOutcome: 0 | 1 | undefined;
      if (collapseOnMeasure) {
        measuredOutcome = rng() < p0 ? 0 : 1;
        current = collapseStateToBasis(measuredOutcome);
      }
      const blochAfter = stateToBlochVector(current);
      trace.push({
        stepIndex: i,
        label: collapseOnMeasure ? `Measure → |${measuredOutcome}⟩` : 'Measure (Pre-collapse)',
        stateAfter: current,
        blochAfter,
        p0,
        p1,
        measuredOutcome,
      });
    } else {
      throw new Error(`Unknown circuit step type at index ${i}.`);
    }
  }

  return {
    finalState: current,
    finalBloch: stateToBlochVector(current),
    finalProbabilities: computeMeasurementProbabilities(current),
    trace,
  };
}
