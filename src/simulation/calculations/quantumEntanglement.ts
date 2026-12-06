import {
  cAbs,
  cAbs2,
  cAdd,
  cConj,
  cExpI,
  cMul,
  cSub,
  complex,
  createGateMatrix,
  formatGateLabel,
  type Complex,
  type GateId,
  type GateMatrix2x2,
  type QubitState,
} from './quantumInformation';

/**
 * Two-Qubit Pure-State & Reduced Density Matrix Calculation Engine.
 *
 * Tensor-factor and basis-ordering convention used consistently throughout:
 * - Qubit 1 is the first (left) tensor factor.
 * - Qubit 2 is the second (right) tensor factor.
 * - Computational basis ordering: (|00⟩, |01⟩, |10⟩, |11⟩), where |q₁q₂⟩ = |q₁⟩ ⊗ |q₂⟩.
 * - |ψ⟩ = α|00⟩ + β|01⟩ + γ|10⟩ + δ|11⟩, with |α|² + |β|² + |γ|² + |δ|² = 1.
 */

export interface TwoQubitState {
  alpha: Complex;
  beta: Complex;
  gamma: Complex;
  delta: Complex;
}

export type TwoQubitBasisId = '00' | '01' | '10' | '11';
export type BellStateId = 'Phi+' | 'Phi-' | 'Psi+' | 'Psi-';

export type Matrix2x2 = readonly [
  readonly [Complex, Complex],
  readonly [Complex, Complex],
];

export type Matrix4x4 = readonly [
  readonly [Complex, Complex, Complex, Complex],
  readonly [Complex, Complex, Complex, Complex],
  readonly [Complex, Complex, Complex, Complex],
  readonly [Complex, Complex, Complex, Complex],
];

export type TwoQubitGateOp =
  | { kind: 'single'; target: 1 | 2; gateId: GateId; angleRad?: number }
  | { kind: 'cnot12' }
  | { kind: 'cnot21' }
  | { kind: 'cz' }
  | { kind: 'cp'; angleRad: number };

export type TwoQubitCircuitStep =
  | { id: string; type: 'gate'; op: TwoQubitGateOp }
  | { id: string; type: 'measure' };

export interface JointProbabilities {
  p00: number;
  p01: number;
  p10: number;
  p11: number;
}

export interface ReducedBlochVector {
  rx: number;
  ry: number;
  rz: number;
  magnitude: number;
}

export interface ReducedStateAnalysis {
  matrix: Matrix2x2;
  trace: number;
  hermiticityError: number;
  eigenvalues: readonly [number, number];
  isPositiveSemidefinite: boolean;
  purity: number;
  vonNeumannEntropyBits: number;
  blochVector: ReducedBlochVector;
}

export type PureEntanglementClass =
  | 'separable'
  | 'partially-entangled'
  | 'maximally-entangled';

export interface BellCorrelations {
  xx: number;
  yy: number;
  zz: number;
}

export interface TwoQubitGateApplicationResult {
  state: TwoQubitState;
  matrix: Matrix4x4;
  unitarityError: number;
  normSquaredAfter: number;
}

export interface JointMeasurementSamplingResult {
  probabilities: JointProbabilities;
  shots: number;
  counts: Record<TwoQubitBasisId, number>;
  frequencies: Record<TwoQubitBasisId, number>;
  diffs: Record<TwoQubitBasisId, number>;
  outcomes: ReadonlyArray<TwoQubitBasisId>;
}

export interface TwoQubitCircuitStepTrace {
  stepIndex: number;
  label: string;
  isMeasurement: boolean;
  stateAfter: TwoQubitState;
  probabilities: JointProbabilities;
  concurrence: number;
  purity1: number;
  purity2: number;
  entropyBits: number;
  measuredOutcome?: TwoQubitBasisId;
}

const INV_SQRT2 = 1 / Math.SQRT2;
const ZERO = complex(0, 0);
const ONE = complex(1, 0);
const NEG_ONE = complex(-1, 0);

const IDENTITY_2X2: GateMatrix2x2 = [
  [ONE, ZERO],
  [ZERO, ONE],
];

function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be finite (got ${value}).`);
  }
}

export function twoQubitStateToArray(
  state: TwoQubitState,
): readonly [Complex, Complex, Complex, Complex] {
  return [state.alpha, state.beta, state.gamma, state.delta];
}

export function arrayToTwoQubitState(
  arr: readonly [Complex, Complex, Complex, Complex],
): TwoQubitState {
  return { alpha: arr[0], beta: arr[1], gamma: arr[2], delta: arr[3] };
}

export function twoQubitNormSquared(state: TwoQubitState): number {
  return (
    cAbs2(state.alpha) +
    cAbs2(state.beta) +
    cAbs2(state.gamma) +
    cAbs2(state.delta)
  );
}

export function validateTwoQubitState(
  state: TwoQubitState,
  tolerance: number = 1e-8,
): void {
  const arr = twoQubitStateToArray(state);
  for (let i = 0; i < 4; i++) {
    assertFinite(arr[i].re, `Amplitude[${i}].re`);
    assertFinite(arr[i].im, `Amplitude[${i}].im`);
  }
  const norm2 = twoQubitNormSquared(state);
  if (Math.abs(norm2 - 1) > tolerance) {
    throw new Error(
      `Two-qubit state is not normalized: |α|²+|β|²+|γ|²+|δ|² = ${norm2.toFixed(8)} (expected 1 ± ${tolerance}).`,
    );
  }
}

export function normalizeTwoQubitState(
  alpha: Complex,
  beta: Complex,
  gamma: Complex,
  delta: Complex,
): TwoQubitState {
  const raw = { alpha, beta, gamma, delta };
  const arr = twoQubitStateToArray(raw);
  for (let i = 0; i < 4; i++) {
    assertFinite(arr[i].re, `Amplitude[${i}].re`);
    assertFinite(arr[i].im, `Amplitude[${i}].im`);
  }
  const norm2 = twoQubitNormSquared(raw);
  if (norm2 <= 1e-15) {
    throw new Error('Cannot normalize the zero vector to a valid quantum state.');
  }
  const invNorm = 1 / Math.sqrt(norm2);
  return {
    alpha: complex(alpha.re * invNorm, alpha.im * invNorm),
    beta: complex(beta.re * invNorm, beta.im * invNorm),
    gamma: complex(gamma.re * invNorm, gamma.im * invNorm),
    delta: complex(delta.re * invNorm, delta.im * invNorm),
  };
}

export function createBasisTwoQubitState(basis: TwoQubitBasisId): TwoQubitState {
  switch (basis) {
    case '00':
      return { alpha: ONE, beta: ZERO, gamma: ZERO, delta: ZERO };
    case '01':
      return { alpha: ZERO, beta: ONE, gamma: ZERO, delta: ZERO };
    case '10':
      return { alpha: ZERO, beta: ZERO, gamma: ONE, delta: ZERO };
    case '11':
      return { alpha: ZERO, beta: ZERO, gamma: ZERO, delta: ONE };
  }
}

/**
 * Tensor product |q1⟩ ⊗ |q2⟩ in basis (|00⟩, |01⟩, |10⟩, |11⟩).
 */
export function createProductState(q1: QubitState, q2: QubitState): TwoQubitState {
  return normalizeTwoQubitState(
    cMul(q1.alpha, q2.alpha),
    cMul(q1.alpha, q2.beta),
    cMul(q1.beta, q2.alpha),
    cMul(q1.beta, q2.beta),
  );
}

/**
 * Educational Bell-state presets (direct state vectors; circuit preparation uses actual gates).
 */
export function createBellState(bell: BellStateId): TwoQubitState {
  const p = complex(INV_SQRT2, 0);
  const m = complex(-INV_SQRT2, 0);
  switch (bell) {
    case 'Phi+':
      return { alpha: p, beta: ZERO, gamma: ZERO, delta: p };
    case 'Phi-':
      return { alpha: p, beta: ZERO, gamma: ZERO, delta: m };
    case 'Psi+':
      return { alpha: ZERO, beta: p, gamma: p, delta: ZERO };
    case 'Psi-':
      return { alpha: ZERO, beta: p, gamma: m, delta: ZERO };
  }
}

/**
 * Partially entangled family |ψ(θ)⟩ = cos(θ)|00⟩ + sin(θ)|11⟩.
 */
export function createPartialEntangledState(thetaRad: number): TwoQubitState {
  assertFinite(thetaRad, 'thetaRad');
  return normalizeTwoQubitState(
    complex(Math.cos(thetaRad), 0),
    ZERO,
    ZERO,
    complex(Math.sin(thetaRad), 0),
  );
}

export function twoQubitInnerProduct(
  psi1: TwoQubitState,
  psi2: TwoQubitState,
): Complex {
  const a1 = twoQubitStateToArray(psi1);
  const a2 = twoQubitStateToArray(psi2);
  let sum = ZERO;
  for (let i = 0; i < 4; i++) {
    sum = cAdd(sum, cMul(cConj(a1[i]), a2[i]));
  }
  return sum;
}

export function areTwoQubitStatesEquivalentUpToGlobalPhase(
  psi1: TwoQubitState,
  psi2: TwoQubitState,
  tolerance: number = 1e-6,
): boolean {
  validateTwoQubitState(psi1, 1e-5);
  validateTwoQubitState(psi2, 1e-5);
  const overlap = cAbs(twoQubitInnerProduct(psi1, psi2));
  return Math.abs(overlap - 1) <= tolerance;
}

/* ---------- 4×4 Operators & Tensor Products ---------- */

export function tensorProduct2x2(A: GateMatrix2x2, B: GateMatrix2x2): Matrix4x4 {
  const rows: Complex[][] = [];
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 2; k++) {
      const row: Complex[] = [];
      for (let j = 0; j < 2; j++) {
        for (let l = 0; l < 2; l++) {
          row.push(cMul(A[i][j], B[k][l]));
        }
      }
      rows.push(row);
    }
  }
  return rows as unknown as Matrix4x4;
}

export function createTwoQubitGateMatrix(op: TwoQubitGateOp): Matrix4x4 {
  switch (op.kind) {
    case 'single': {
      if (op.target !== 1 && op.target !== 2) {
        throw new Error(`Invalid qubit target ${String(op.target)}; expected 1 or 2.`);
      }
      const U = createGateMatrix(op.gateId, op.angleRad ?? Math.PI / 2);
      return op.target === 1
        ? tensorProduct2x2(U, IDENTITY_2X2)
        : tensorProduct2x2(IDENTITY_2X2, U);
    }
    case 'cnot12':
      return [
        [ONE, ZERO, ZERO, ZERO],
        [ZERO, ONE, ZERO, ZERO],
        [ZERO, ZERO, ZERO, ONE],
        [ZERO, ZERO, ONE, ZERO],
      ];
    case 'cnot21':
      return [
        [ONE, ZERO, ZERO, ZERO],
        [ZERO, ZERO, ZERO, ONE],
        [ZERO, ZERO, ONE, ZERO],
        [ZERO, ONE, ZERO, ZERO],
      ];
    case 'cz':
      return [
        [ONE, ZERO, ZERO, ZERO],
        [ZERO, ONE, ZERO, ZERO],
        [ZERO, ZERO, ONE, ZERO],
        [ZERO, ZERO, ZERO, NEG_ONE],
      ];
    case 'cp': {
      assertFinite(op.angleRad, 'Controlled-phase angle');
      return [
        [ONE, ZERO, ZERO, ZERO],
        [ZERO, ONE, ZERO, ZERO],
        [ZERO, ZERO, ONE, ZERO],
        [ZERO, ZERO, ZERO, cExpI(op.angleRad)],
      ];
    }
  }
}

export function computeMatrix4x4UnitarityError(U: Matrix4x4): number {
  let frob2 = 0;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let entry = ZERO;
      for (let k = 0; k < 4; k++) {
        entry = cAdd(entry, cMul(cConj(U[k][i]), U[k][j]));
      }
      const target = i === j ? ONE : ZERO;
      const diff = cSub(entry, target);
      frob2 += cAbs2(diff);
    }
  }
  return Math.sqrt(frob2);
}

export function applyMatrix4x4ToState(
  state: TwoQubitState,
  matrix: Matrix4x4,
): TwoQubitState {
  validateTwoQubitState(state, 1e-6);
  const vec = twoQubitStateToArray(state);
  const out: Complex[] = [];
  for (let i = 0; i < 4; i++) {
    let acc = ZERO;
    for (let j = 0; j < 4; j++) {
      acc = cAdd(acc, cMul(matrix[i][j], vec[j]));
    }
    out.push(acc);
  }
  return arrayToTwoQubitState(
    out as unknown as readonly [Complex, Complex, Complex, Complex],
  );
}

export function applyTwoQubitGate(
  state: TwoQubitState,
  op: TwoQubitGateOp,
): TwoQubitGateApplicationResult {
  const matrix = createTwoQubitGateMatrix(op);
  const unitarityError = computeMatrix4x4UnitarityError(matrix);
  const nextRaw = applyMatrix4x4ToState(state, matrix);
  const normSquaredAfter = twoQubitNormSquared(nextRaw);
  const normalized = normalizeTwoQubitState(
    nextRaw.alpha,
    nextRaw.beta,
    nextRaw.gamma,
    nextRaw.delta,
  );
  return {
    state: normalized,
    matrix,
    unitarityError,
    normSquaredAfter,
  };
}

export function formatTwoQubitOpLabel(op: TwoQubitGateOp): string {
  switch (op.kind) {
    case 'single':
      return `${formatGateLabel(op.gateId, op.angleRad)} (q${op.target})`;
    case 'cnot12':
      return 'CNOT (q1→q2)';
    case 'cnot21':
      return 'CNOT (q2→q1)';
    case 'cz':
      return 'CZ';
    case 'cp': {
      const deg = Math.round((op.angleRad * 180) / Math.PI);
      return `CP(${deg}°)`;
    }
  }
}

/* ---------- Density Matrices, Partial Trace & Entanglement ---------- */

export function computeTwoQubitDensityMatrix(state: TwoQubitState): Matrix4x4 {
  validateTwoQubitState(state, 1e-6);
  const v = twoQubitStateToArray(state);
  const rows: Complex[][] = [];
  for (let i = 0; i < 4; i++) {
    const row: Complex[] = [];
    for (let j = 0; j < 4; j++) {
      row.push(cMul(v[i], cConj(v[j])));
    }
    rows.push(row);
  }
  return rows as unknown as Matrix4x4;
}

/**
 * Explicit partial trace over Qubit 2: ρ₁[i, j] = Σ_{k∈{0,1}} ρ[2i+k, 2j+k].
 */
export function partialTraceQubit2(rho: Matrix4x4): Matrix2x2 {
  const out: Complex[][] = [
    [ZERO, ZERO],
    [ZERO, ZERO],
  ];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      out[i][j] = cAdd(rho[2 * i][2 * j], rho[2 * i + 1][2 * j + 1]);
    }
  }
  return out as unknown as Matrix2x2;
}

/**
 * Explicit partial trace over Qubit 1: ρ₂[i, j] = Σ_{k∈{0,1}} ρ[2k+i, 2k+j].
 */
export function partialTraceQubit1(rho: Matrix4x4): Matrix2x2 {
  const out: Complex[][] = [
    [ZERO, ZERO],
    [ZERO, ZERO],
  ];
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      out[i][j] = cAdd(rho[i][j], rho[2 + i][2 + j]);
    }
  }
  return out as unknown as Matrix2x2;
}

/**
 * Reduced density matrices via coefficient matrix A = [[α, β], [γ, δ]]:
 * ρ₁ = A A†,  ρ₂ = A^T A*.
 */
export function computeReducedDensityMatrices(state: TwoQubitState): {
  rho1: Matrix2x2;
  rho2: Matrix2x2;
} {
  validateTwoQubitState(state, 1e-6);
  const { alpha, beta, gamma, delta } = state;

  const rho1: Matrix2x2 = [
    [
      cAdd(cMul(alpha, cConj(alpha)), cMul(beta, cConj(beta))),
      cAdd(cMul(alpha, cConj(gamma)), cMul(beta, cConj(delta))),
    ],
    [
      cAdd(cMul(gamma, cConj(alpha)), cMul(delta, cConj(beta))),
      cAdd(cMul(gamma, cConj(gamma)), cMul(delta, cConj(delta))),
    ],
  ];

  const rho2: Matrix2x2 = [
    [
      cAdd(cMul(alpha, cConj(alpha)), cMul(gamma, cConj(gamma))),
      cAdd(cMul(alpha, cConj(beta)), cMul(gamma, cConj(delta))),
    ],
    [
      cAdd(cMul(beta, cConj(alpha)), cMul(delta, cConj(gamma))),
      cAdd(cMul(beta, cConj(beta)), cMul(delta, cConj(delta))),
    ],
  ];

  return { rho1, rho2 };
}

export function analyzeReducedDensityMatrix(rho: Matrix2x2): ReducedStateAnalysis {
  const r00 = rho[0][0];
  const r01 = rho[0][1];
  const r10 = rho[1][0];
  const r11 = rho[1][1];

  const trace = r00.re + r11.re;

  // ||ρ − ρ†||_F
  const d00 = cSub(r00, cConj(r00));
  const d01 = cSub(r01, cConj(r10));
  const d10 = cSub(r10, cConj(r01));
  const d11 = cSub(r11, cConj(r11));
  const hermiticityError = Math.sqrt(
    cAbs2(d00) + cAbs2(d01) + cAbs2(d10) + cAbs2(d11),
  );

  // Eigenvalues of 2×2 Hermitian matrix: (tr ± sqrt((r00 - r11)^2 + 4|r01|^2)) / 2
  const diffDiag = r00.re - r11.re;
  const disc = Math.sqrt(Math.max(0, diffDiag * diffDiag + 4 * cAbs2(r01)));
  const lambda1 = 0.5 * (trace + disc);
  const lambda2 = 0.5 * (trace - disc);
  const isPositiveSemidefinite = lambda1 >= -1e-9 && lambda2 >= -1e-9;

  // Purity Tr(ρ²)
  let purity = 0;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      purity += cAbs2(rho[i][j]);
    }
  }

  // Von Neumann entropy S(ρ) = -Σ λ_i log2(λ_i), handling 0 log2 0 = 0
  const term = (lam: number): number => {
    if (lam <= 1e-12) return 0;
    return -lam * Math.log2(lam);
  };
  const vonNeumannEntropyBits = Math.max(0, term(lambda1) + term(lambda2));

  // Reduced Bloch vector r_k = Tr(ρ σ_k) — NOT normalized to unit length
  const rx = 2 * r01.re;
  const ry = 2 * r01.im;
  const rz = r00.re - r11.re;
  const magnitude = Math.sqrt(rx * rx + ry * ry + rz * rz);

  return {
    matrix: rho,
    trace,
    hermiticityError,
    eigenvalues: [lambda1, lambda2],
    isPositiveSemidefinite,
    purity,
    vonNeumannEntropyBits,
    blochVector: { rx, ry, rz, magnitude },
  };
}

/**
 * Pure-state concurrence C = 2 |αδ − βγ| ∈ [0, 1].
 * Valid strictly for pure two-qubit states (not a general mixed-state formula).
 */
export function computePureStateConcurrence(state: TwoQubitState): number {
  validateTwoQubitState(state, 1e-6);
  const det = cSub(cMul(state.alpha, state.delta), cMul(state.beta, state.gamma));
  const raw = 2 * cAbs(det);
  return Math.min(1, Math.max(0, raw));
}

export function classifyPureEntanglement(
  concurrence: number,
  tolerance: number = 1e-6,
): PureEntanglementClass {
  if (concurrence <= tolerance) return 'separable';
  if (Math.abs(concurrence - 1) <= tolerance) return 'maximally-entangled';
  return 'partially-entangled';
}

/* ---------- Joint Measurement & Pauli Correlations ---------- */

export function computeJointProbabilities(
  state: TwoQubitState,
): JointProbabilities {
  validateTwoQubitState(state, 1e-6);
  return {
    p00: cAbs2(state.alpha),
    p01: cAbs2(state.beta),
    p10: cAbs2(state.gamma),
    p11: cAbs2(state.delta),
  };
}

export function collapseTwoQubitToBasis(
  outcome: TwoQubitBasisId,
): TwoQubitState {
  return createBasisTwoQubitState(outcome);
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleJointMeasurements(
  state: TwoQubitState,
  shots: number,
  seed?: number,
): JointMeasurementSamplingResult {
  if (!Number.isInteger(shots) || shots <= 0 || shots > 100000) {
    throw new Error(`Shot count must be an integer between 1 and 100000 (got ${shots}).`);
  }
  const probabilities = computeJointProbabilities(state);
  const rng =
    seed !== undefined ? createMulberry32(seed) : () => Math.random();

  const counts: Record<TwoQubitBasisId, number> = {
    '00': 0,
    '01': 0,
    '10': 0,
    '11': 0,
  };
  const outcomes: TwoQubitBasisId[] = [];

  const c00 = probabilities.p00;
  const c01 = c00 + probabilities.p01;
  const c10 = c01 + probabilities.p10;

  for (let i = 0; i < shots; i++) {
    const r = rng();
    let outcome: TwoQubitBasisId;
    if (r < c00) outcome = '00';
    else if (r < c01) outcome = '01';
    else if (r < c10) outcome = '10';
    else outcome = '11';

    counts[outcome] += 1;
    outcomes.push(outcome);
  }

  const frequencies: Record<TwoQubitBasisId, number> = {
    '00': counts['00'] / shots,
    '01': counts['01'] / shots,
    '10': counts['10'] / shots,
    '11': counts['11'] / shots,
  };

  const diffs: Record<TwoQubitBasisId, number> = {
    '00': Math.abs(frequencies['00'] - probabilities.p00),
    '01': Math.abs(frequencies['01'] - probabilities.p01),
    '10': Math.abs(frequencies['10'] - probabilities.p10),
    '11': Math.abs(frequencies['11'] - probabilities.p11),
  };

  return {
    probabilities,
    shots,
    counts,
    frequencies,
    diffs,
    outcomes,
  };
}

export function computePauliCorrelation(
  state: TwoQubitState,
  op1: 'I' | 'X' | 'Y' | 'Z',
  op2: 'I' | 'X' | 'Y' | 'Z',
): number {
  const m1 = createGateMatrix(op1);
  const m2 = createGateMatrix(op2);
  const op = tensorProduct2x2(m1, m2);
  const evolved = applyMatrix4x4ToState(state, op);
  return twoQubitInnerProduct(state, evolved).re;
}

export function computeBellCorrelations(state: TwoQubitState): BellCorrelations {
  return {
    xx: computePauliCorrelation(state, 'X', 'X'),
    yy: computePauliCorrelation(state, 'Y', 'Y'),
    zz: computePauliCorrelation(state, 'Z', 'Z'),
  };
}

/* ---------- Ordered Two-Qubit Circuit Evaluation ---------- */

export function evaluateTwoQubitCircuit(
  initialState: TwoQubitState,
  steps: ReadonlyArray<TwoQubitCircuitStep>,
  options: { collapseOnMeasure?: boolean; seed?: number } = {},
): {
  finalState: TwoQubitState;
  finalProbabilities: JointProbabilities;
  finalConcurrence: number;
  trace: TwoQubitCircuitStepTrace[];
} {
  validateTwoQubitState(initialState, 1e-6);
  const collapseOnMeasure = options.collapseOnMeasure ?? true;
  let current = initialState;
  const trace: TwoQubitCircuitStepTrace[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.type === 'measure') {
      let measuredOutcome: TwoQubitBasisId | undefined;
      if (collapseOnMeasure) {
        const seed = options.seed !== undefined ? options.seed + i : undefined;
        const sample = sampleJointMeasurements(current, 1, seed);
        measuredOutcome = sample.outcomes[0];
        current = collapseTwoQubitToBasis(measuredOutcome);
      }
      const { rho1, rho2 } = computeReducedDensityMatrices(current);
      const a1 = analyzeReducedDensityMatrix(rho1);
      const a2 = analyzeReducedDensityMatrix(rho2);
      trace.push({
        stepIndex: i,
        label: 'Measure (q₁, q₂)',
        isMeasurement: true,
        stateAfter: current,
        probabilities: computeJointProbabilities(current),
        concurrence: computePureStateConcurrence(current),
        purity1: a1.purity,
        purity2: a2.purity,
        entropyBits: a1.vonNeumannEntropyBits,
        measuredOutcome,
      });
    } else {
      current = applyTwoQubitGate(current, step.op).state;
      const { rho1, rho2 } = computeReducedDensityMatrices(current);
      const a1 = analyzeReducedDensityMatrix(rho1);
      const a2 = analyzeReducedDensityMatrix(rho2);
      trace.push({
        stepIndex: i,
        label: formatTwoQubitOpLabel(step.op),
        isMeasurement: false,
        stateAfter: current,
        probabilities: computeJointProbabilities(current),
        concurrence: computePureStateConcurrence(current),
        purity1: a1.purity,
        purity2: a2.purity,
        entropyBits: a1.vonNeumannEntropyBits,
      });
    }
  }

  return {
    finalState: current,
    finalProbabilities: computeJointProbabilities(current),
    finalConcurrence: computePureStateConcurrence(current),
    trace,
  };
}
