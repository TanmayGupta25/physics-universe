import {
  analyzeReducedDensityMatrix,
  type Matrix2x2,
  type ReducedStateAnalysis,
} from './quantumEntanglement';
import {
  cAbs,
  cAbs2,
  cAdd,
  cConj,
  cMul,
  complex,
  createGateMatrix,
  formatGateLabel,
  type Complex,
  type GateId,
  type GateMatrix2x2,
  type QubitState,
} from './quantumInformation';

/**
 * Three-Qubit Pure-State, Gate, Measurement & Reduced Density Matrix Engine.
 *
 * Qubit-ordering convention (enforced everywhere):
 * - Qubit 1 (index 1): Most Significant Bit (weight 4)
 * - Qubit 2 (index 2): Middle Bit (weight 2)
 * - Qubit 3 (index 3): Least Significant Bit (weight 1)
 * - Computational basis order: |000⟩ (0), |001⟩ (1), ..., |111⟩ (7).
 * - |ψ⟩ = Σ_{k=0}^{7} a_k |k⟩, with Σ |a_k|² = 1.
 */

export type QubitIndex3 = 1 | 2 | 3;

export type ThreeQubitBasisId =
  | '000'
  | '001'
  | '010'
  | '011'
  | '100'
  | '101'
  | '110'
  | '111';

export type ThreeQubitAmplitudes = readonly [
  Complex,
  Complex,
  Complex,
  Complex,
  Complex,
  Complex,
  Complex,
  Complex,
];

export type ThreeQubitGateOp =
  | { kind: 'single'; target: QubitIndex3; gateId: GateId; angleRad?: number }
  | { kind: 'cnot'; control: QubitIndex3; target: QubitIndex3 }
  | { kind: 'cz'; control: QubitIndex3; target: QubitIndex3 }
  | { kind: 'swap'; qA: QubitIndex3; qB: QubitIndex3 }
  | {
      kind: 'toffoli';
      control1: QubitIndex3;
      control2: QubitIndex3;
      target: QubitIndex3;
    };

export type ThreeQubitCircuitStep =
  | { id: string; type: 'gate'; op: ThreeQubitGateOp }
  | { id: string; type: 'measure'; targets: ReadonlyArray<QubitIndex3> };

export interface ThreeQubitCircuitTrace {
  stepIndex: number;
  label: string;
  isMeasurement: boolean;
  stateAfter: ThreeQubitAmplitudes;
  normSquared: number;
  probabilities: readonly number[];
  measuredBits?: string;
}

export const THREE_QUBIT_BASIS_IDS: readonly ThreeQubitBasisId[] = [
  '000',
  '001',
  '010',
  '011',
  '100',
  '101',
  '110',
  '111',
];

const ZERO = complex(0, 0);
const ONE = complex(1, 0);
const INV_SQRT2 = 1 / Math.SQRT2;
const INV_SQRT3 = 1 / Math.sqrt(3);
const INV_SQRT8 = 1 / Math.sqrt(8);

function assertValidQubitIndex(q: number, role: string): asserts q is QubitIndex3 {
  if (q !== 1 && q !== 2 && q !== 3) {
    throw new Error(`${role} must be qubit 1, 2, or 3 (got ${q}).`);
  }
}

/** Bit mask for Qubit 1 (bit 2), Qubit 2 (bit 1), Qubit 3 (bit 0). */
function qubitBitShift(q: QubitIndex3): number {
  return 3 - q;
}

export function threeQubitNormSquared(amps: ThreeQubitAmplitudes): number {
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    sum += cAbs2(amps[i]);
  }
  return sum;
}

export function validateThreeQubitState(
  amps: ReadonlyArray<Complex>,
  tolerance: number = 1e-8,
): asserts amps is ThreeQubitAmplitudes {
  if (!Array.isArray(amps) || amps.length !== 8) {
    throw new Error(
      `Three-qubit state must have exactly 8 amplitudes (got ${Array.isArray(amps) ? amps.length : typeof amps}).`,
    );
  }
  let norm2 = 0;
  for (let i = 0; i < 8; i++) {
    const a = amps[i];
    if (!a || !Number.isFinite(a.re) || !Number.isFinite(a.im)) {
      throw new Error(`Amplitude at index ${i} must be finite.`);
    }
    norm2 += cAbs2(a);
  }
  if (Math.abs(norm2 - 1) > tolerance) {
    throw new Error(
      `Three-qubit state is not normalized: Σ|a_k|² = ${norm2.toFixed(8)} (expected 1 ± ${tolerance}).`,
    );
  }
}

export function normalizeThreeQubitState(
  amps: ReadonlyArray<Complex>,
): ThreeQubitAmplitudes {
  if (!Array.isArray(amps) || amps.length !== 8) {
    throw new Error(
      `Three-qubit state must have 8 amplitudes (got ${Array.isArray(amps) ? amps.length : typeof amps}).`,
    );
  }
  let norm2 = 0;
  for (let i = 0; i < 8; i++) {
    const a = amps[i];
    if (!a || !Number.isFinite(a.re) || !Number.isFinite(a.im)) {
      throw new Error(`Amplitude at index ${i} must be finite.`);
    }
    norm2 += cAbs2(a);
  }
  if (norm2 <= 1e-15) {
    throw new Error('Cannot normalize the zero vector to a three-qubit quantum state.');
  }
  const inv = 1 / Math.sqrt(norm2);
  return amps.map((a) =>
    complex(a.re * inv, a.im * inv),
  ) as unknown as ThreeQubitAmplitudes;
}

export function createBasisThreeQubitState(
  basis: ThreeQubitBasisId,
): ThreeQubitAmplitudes {
  const idx = THREE_QUBIT_BASIS_IDS.indexOf(basis);
  if (idx < 0) {
    throw new Error(`Invalid three-qubit basis state "${basis}".`);
  }
  const arr = Array.from({ length: 8 }, (_, i) => (i === idx ? ONE : ZERO));
  return arr as unknown as ThreeQubitAmplitudes;
}

export function createProductThreeQubitState(
  q1: QubitState,
  q2: QubitState,
  q3: QubitState,
): ThreeQubitAmplitudes {
  const arr: Complex[] = [];
  const a1 = [q1.alpha, q1.beta];
  const a2 = [q2.alpha, q2.beta];
  const a3 = [q3.alpha, q3.beta];
  for (let b1 = 0; b1 < 2; b1++) {
    for (let b2 = 0; b2 < 2; b2++) {
      for (let b3 = 0; b3 < 2; b3++) {
        arr.push(cMul(cMul(a1[b1], a2[b2]), a3[b3]));
      }
    }
  }
  return normalizeThreeQubitState(arr);
}

export function createPlusThreeQubitState(): ThreeQubitAmplitudes {
  const p = complex(INV_SQRT8, 0);
  return [p, p, p, p, p, p, p, p];
}

export function createGhzState(): ThreeQubitAmplitudes {
  const p = complex(INV_SQRT2, 0);
  return [p, ZERO, ZERO, ZERO, ZERO, ZERO, ZERO, p];
}

export function createWState(): ThreeQubitAmplitudes {
  const p = complex(INV_SQRT3, 0);
  // |001⟩ (1), |010⟩ (2), |100⟩ (4)
  return [ZERO, p, p, ZERO, p, ZERO, ZERO, ZERO];
}

export function createBellPairPlusZero(
  pair: '12' | '13' | '23',
): ThreeQubitAmplitudes {
  const p = complex(INV_SQRT2, 0);
  if (pair === '12') {
    // (|000⟩ + |110⟩)/√2
    return [p, ZERO, ZERO, ZERO, ZERO, ZERO, p, ZERO];
  }
  if (pair === '13') {
    // (|000⟩ + |101⟩)/√2
    return [p, ZERO, ZERO, ZERO, ZERO, p, ZERO, ZERO];
  }
  // (|000⟩ + |011⟩)/√2
  return [p, ZERO, ZERO, p, ZERO, ZERO, ZERO, ZERO];
}

export function threeQubitInnerProduct(
  psi1: ThreeQubitAmplitudes,
  psi2: ThreeQubitAmplitudes,
): Complex {
  let sum = ZERO;
  for (let i = 0; i < 8; i++) {
    sum = cAdd(sum, cMul(cConj(psi1[i]), psi2[i]));
  }
  return sum;
}

export function threeQubitPureFidelity(
  psi1: ThreeQubitAmplitudes,
  psi2: ThreeQubitAmplitudes,
): number {
  validateThreeQubitState(psi1, 1e-6);
  validateThreeQubitState(psi2, 1e-6);
  const ov = cAbs(threeQubitInnerProduct(psi1, psi2));
  return Math.min(1, Math.max(0, ov * ov));
}

export function areThreeQubitStatesEquivalentUpToGlobalPhase(
  psi1: ThreeQubitAmplitudes,
  psi2: ThreeQubitAmplitudes,
  tolerance: number = 1e-6,
): boolean {
  validateThreeQubitState(psi1, 1e-5);
  validateThreeQubitState(psi2, 1e-5);
  const ov = cAbs(threeQubitInnerProduct(psi1, psi2));
  return Math.abs(ov - 1) <= tolerance;
}

/* ---------- Gate Application ---------- */

export function applySingleQubitGate3(
  amps: ThreeQubitAmplitudes,
  target: QubitIndex3,
  gateId: GateId,
  angleRad?: number,
): ThreeQubitAmplitudes {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(target, 'Target');
  const U: GateMatrix2x2 = createGateMatrix(gateId, angleRad ?? Math.PI / 2);
  const shift = qubitBitShift(target);
  const mask = 1 << shift;
  const out = [...amps];

  for (let i = 0; i < 8; i++) {
    if ((i & mask) === 0) {
      const i0 = i;
      const i1 = i | mask;
      const a0 = amps[i0];
      const a1 = amps[i1];
      out[i0] = cAdd(cMul(U[0][0], a0), cMul(U[0][1], a1));
      out[i1] = cAdd(cMul(U[1][0], a0), cMul(U[1][1], a1));
    }
  }
  return normalizeThreeQubitState(out);
}

export function applyCnot3(
  amps: ThreeQubitAmplitudes,
  control: QubitIndex3,
  target: QubitIndex3,
): ThreeQubitAmplitudes {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(control, 'Control');
  assertValidQubitIndex(target, 'Target');
  if (control === target) {
    throw new Error('CNOT control and target qubits must be distinct.');
  }
  const cMask = 1 << qubitBitShift(control);
  const tMask = 1 << qubitBitShift(target);
  const out = [...amps];
  for (let i = 0; i < 8; i++) {
    if ((i & cMask) !== 0 && (i & tMask) === 0) {
      const partner = i | tMask;
      out[i] = amps[partner];
      out[partner] = amps[i];
    }
  }
  return out as unknown as ThreeQubitAmplitudes;
}

export function applyCz3(
  amps: ThreeQubitAmplitudes,
  control: QubitIndex3,
  target: QubitIndex3,
): ThreeQubitAmplitudes {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(control, 'Control');
  assertValidQubitIndex(target, 'Target');
  if (control === target) {
    throw new Error('CZ control and target qubits must be distinct.');
  }
  const cMask = 1 << qubitBitShift(control);
  const tMask = 1 << qubitBitShift(target);
  return amps.map((a, i) =>
    (i & cMask) !== 0 && (i & tMask) !== 0 ? complex(-a.re, -a.im) : a,
  ) as unknown as ThreeQubitAmplitudes;
}

export function applySwap3(
  amps: ThreeQubitAmplitudes,
  qA: QubitIndex3,
  qB: QubitIndex3,
): ThreeQubitAmplitudes {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(qA, 'Qubit A');
  assertValidQubitIndex(qB, 'Qubit B');
  if (qA === qB) {
    throw new Error('SWAP qubits must be distinct.');
  }
  const mA = 1 << qubitBitShift(qA);
  const mB = 1 << qubitBitShift(qB);
  const out = [...amps];
  for (let i = 0; i < 8; i++) {
    const bitA = (i & mA) !== 0 ? 1 : 0;
    const bitB = (i & mB) !== 0 ? 1 : 0;
    if (bitA === 0 && bitB === 1) {
      const swapped = (i | mA) & ~mB;
      out[i] = amps[swapped];
      out[swapped] = amps[i];
    }
  }
  return out as unknown as ThreeQubitAmplitudes;
}

export function applyToffoli3(
  amps: ThreeQubitAmplitudes,
  control1: QubitIndex3,
  control2: QubitIndex3,
  target: QubitIndex3,
): ThreeQubitAmplitudes {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(control1, 'Control 1');
  assertValidQubitIndex(control2, 'Control 2');
  assertValidQubitIndex(target, 'Target');
  if (control1 === control2 || control1 === target || control2 === target) {
    throw new Error('Toffoli controls and target must all be distinct qubits.');
  }
  const m1 = 1 << qubitBitShift(control1);
  const m2 = 1 << qubitBitShift(control2);
  const mT = 1 << qubitBitShift(target);
  const out = [...amps];
  for (let i = 0; i < 8; i++) {
    if ((i & m1) !== 0 && (i & m2) !== 0 && (i & mT) === 0) {
      const partner = i | mT;
      out[i] = amps[partner];
      out[partner] = amps[i];
    }
  }
  return out as unknown as ThreeQubitAmplitudes;
}

export function applyThreeQubitGate(
  amps: ThreeQubitAmplitudes,
  op: ThreeQubitGateOp,
): ThreeQubitAmplitudes {
  switch (op.kind) {
    case 'single':
      return applySingleQubitGate3(amps, op.target, op.gateId, op.angleRad);
    case 'cnot':
      return applyCnot3(amps, op.control, op.target);
    case 'cz':
      return applyCz3(amps, op.control, op.target);
    case 'swap':
      return applySwap3(amps, op.qA, op.qB);
    case 'toffoli':
      return applyToffoli3(amps, op.control1, op.control2, op.target);
  }
}

export function formatThreeQubitGateLabel(op: ThreeQubitGateOp): string {
  switch (op.kind) {
    case 'single':
      return `${formatGateLabel(op.gateId, op.angleRad)} (q${op.target})`;
    case 'cnot':
      return `CNOT (q${op.control}→q${op.target})`;
    case 'cz':
      return `CZ (q${op.control},q${op.target})`;
    case 'swap':
      return `SWAP (q${op.qA},q${op.qB})`;
    case 'toffoli':
      return `CCNOT (q${op.control1},q${op.control2}→q${op.target})`;
  }
}

/* ---------- Probabilities, Measurements & Partial Traces ---------- */

export function computeThreeQubitProbabilities(
  amps: ThreeQubitAmplitudes,
): readonly number[] {
  validateThreeQubitState(amps, 1e-6);
  return amps.map((a) => cAbs2(a));
}

export function computeSingleQubitMarginal(
  amps: ThreeQubitAmplitudes,
  target: QubitIndex3,
): { p0: number; p1: number } {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(target, 'Target');
  const mask = 1 << qubitBitShift(target);
  let p0 = 0;
  let p1 = 0;
  for (let i = 0; i < 8; i++) {
    const p = cAbs2(amps[i]);
    if ((i & mask) === 0) p0 += p;
    else p1 += p;
  }
  return { p0, p1 };
}

export function computeTwoQubitMarginal(
  amps: ThreeQubitAmplitudes,
  qA: QubitIndex3,
  qB: QubitIndex3,
): { p00: number; p01: number; p10: number; p11: number } {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(qA, 'Qubit A');
  assertValidQubitIndex(qB, 'Qubit B');
  if (qA === qB) {
    throw new Error('Two-qubit marginal requires two distinct qubits.');
  }
  const mA = 1 << qubitBitShift(qA);
  const mB = 1 << qubitBitShift(qB);
  let p00 = 0;
  let p01 = 0;
  let p10 = 0;
  let p11 = 0;
  for (let i = 0; i < 8; i++) {
    const bA = (i & mA) !== 0 ? 1 : 0;
    const bB = (i & mB) !== 0 ? 1 : 0;
    const p = cAbs2(amps[i]);
    if (bA === 0 && bB === 0) p00 += p;
    else if (bA === 0 && bB === 1) p01 += p;
    else if (bA === 1 && bB === 0) p10 += p;
    else p11 += p;
  }
  return { p00, p01, p10, p11 };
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

export function measureThreeQubitSubsystem(
  amps: ThreeQubitAmplitudes,
  targets: ReadonlyArray<QubitIndex3>,
  seed?: number,
): {
  outcomeBits: string;
  outcomeProbability: number;
  collapsedState: ThreeQubitAmplitudes;
} {
  validateThreeQubitState(amps, 1e-6);
  if (!Array.isArray(targets) || targets.length === 0 || targets.length > 3) {
    throw new Error('Measurement targets must contain 1, 2, or 3 qubits.');
  }
  const unique = new Set<QubitIndex3>();
  for (const t of targets) {
    assertValidQubitIndex(t, 'Measurement target');
    if (unique.has(t)) {
      throw new Error(`Duplicate measurement target qubit ${t}.`);
    }
    unique.add(t);
  }

  // Group indices by outcome string over `targets`
  const branches = new Map<string, { prob: number; indices: number[] }>();
  for (let i = 0; i < 8; i++) {
    const bits = targets
      .map((t) => ((i & (1 << qubitBitShift(t))) !== 0 ? '1' : '0'))
      .join('');
    const p = cAbs2(amps[i]);
    const entry = branches.get(bits);
    if (entry) {
      entry.prob += p;
      entry.indices.push(i);
    } else {
      branches.set(bits, { prob: p, indices: [i] });
    }
  }

  const rng = seed !== undefined ? createMulberry32(seed) : () => Math.random();
  const r = rng();
  const sortedKeys = Array.from(branches.keys()).sort();
  let cum = 0;
  let chosenKey = sortedKeys[sortedKeys.length - 1];
  for (const key of sortedKeys) {
    const b = branches.get(key)!;
    cum += b.prob;
    if (r < cum) {
      chosenKey = key;
      break;
    }
  }

  const chosen = branches.get(chosenKey)!;
  const projected = Array.from({ length: 8 }, () => ZERO);
  for (const idx of chosen.indices) {
    projected[idx] = amps[idx];
  }

  return {
    outcomeBits: chosenKey,
    outcomeProbability: chosen.prob,
    collapsedState: normalizeThreeQubitState(projected),
  };
}

/**
 * Exact partial trace over the other two qubits to obtain ρ_target ∈ ℂ^{2×2}.
 */
export function computeReducedSingleQubitDensityMatrix(
  amps: ThreeQubitAmplitudes,
  target: QubitIndex3,
): Matrix2x2 {
  validateThreeQubitState(amps, 1e-6);
  assertValidQubitIndex(target, 'Target');
  const mask = 1 << qubitBitShift(target);

  let r00 = ZERO;
  let r01 = ZERO;
  let r10 = ZERO;
  let r11 = ZERO;

  for (let i = 0; i < 8; i++) {
    if ((i & mask) === 0) {
      const i0 = i;
      const i1 = i | mask;
      const a0 = amps[i0];
      const a1 = amps[i1];
      r00 = cAdd(r00, cMul(a0, cConj(a0)));
      r01 = cAdd(r01, cMul(a0, cConj(a1)));
      r10 = cAdd(r10, cMul(a1, cConj(a0)));
      r11 = cAdd(r11, cMul(a1, cConj(a1)));
    }
  }

  return [
    [r00, r01],
    [r10, r11],
  ];
}

export function analyzeThreeQubitReducedStates(
  amps: ThreeQubitAmplitudes,
): { q1: ReducedStateAnalysis; q2: ReducedStateAnalysis; q3: ReducedStateAnalysis } {
  return {
    q1: analyzeReducedDensityMatrix(computeReducedSingleQubitDensityMatrix(amps, 1)),
    q2: analyzeReducedDensityMatrix(computeReducedSingleQubitDensityMatrix(amps, 2)),
    q3: analyzeReducedDensityMatrix(computeReducedSingleQubitDensityMatrix(amps, 3)),
  };
}

/**
 * Exact expectation value ⟨ψ|(σ₁ ⊗ σ₂ ⊗ σ₃)|ψ⟩ via direct gate application.
 */
export function computeThreeQubitPauliExpectation(
  amps: ThreeQubitAmplitudes,
  op1: 'I' | 'X' | 'Y' | 'Z',
  op2: 'I' | 'X' | 'Y' | 'Z',
  op3: 'I' | 'X' | 'Y' | 'Z',
): number {
  let evolved = amps;
  if (op1 !== 'I') evolved = applySingleQubitGate3(evolved, 1, op1);
  if (op2 !== 'I') evolved = applySingleQubitGate3(evolved, 2, op2);
  if (op3 !== 'I') evolved = applySingleQubitGate3(evolved, 3, op3);
  return threeQubitInnerProduct(amps, evolved).re;
}

export function evaluateThreeQubitCircuit(
  initial: ThreeQubitAmplitudes,
  steps: ReadonlyArray<ThreeQubitCircuitStep>,
  options: { seed?: number } = {},
): {
  finalState: ThreeQubitAmplitudes;
  finalProbabilities: readonly number[];
  trace: ThreeQubitCircuitTrace[];
} {
  validateThreeQubitState(initial, 1e-6);
  let current = initial;
  const trace: ThreeQubitCircuitTrace[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.type === 'measure') {
      const seed = options.seed !== undefined ? options.seed + i : undefined;
      const m = measureThreeQubitSubsystem(current, step.targets, seed);
      current = m.collapsedState;
      trace.push({
        stepIndex: i,
        label: `Measure (q${step.targets.join(',q')})`,
        isMeasurement: true,
        stateAfter: current,
        normSquared: threeQubitNormSquared(current),
        probabilities: computeThreeQubitProbabilities(current),
        measuredBits: m.outcomeBits,
      });
    } else {
      current = applyThreeQubitGate(current, step.op);
      trace.push({
        stepIndex: i,
        label: formatThreeQubitGateLabel(step.op),
        isMeasurement: false,
        stateAfter: current,
        normSquared: threeQubitNormSquared(current),
        probabilities: computeThreeQubitProbabilities(current),
      });
    }
  }

  return {
    finalState: current,
    finalProbabilities: computeThreeQubitProbabilities(current),
    trace,
  };
}
