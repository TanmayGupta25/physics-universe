import { createGateMatrix, type GateId } from './quantumInformation';

/**
 * Configurable Pure-State n-Qubit Quantum Simulator Engine.
 *
 * Qubit-ordering convention (consistent with Milestone 7):
 * - Qubit 1 is the Most Significant Bit (bit position n - 1, weight 2^(n-1)).
 * - Qubit n is the Least Significant Bit (bit position 0, weight 1).
 * - Computational-basis index x ∈ [0, 2^n - 1] represents |b₁ b₂ … bₙ⟩.
 *
 * Performance & Memory Policy:
 * - State vectors use contiguous Float64Array buffers (16 bytes per amplitude).
 * - Local gates operate directly on amplitude pairs in O(2^n) without allocating 2^n × 2^n matrices.
 * - Default interactive limit: 16 qubits (~1 MiB per state vector); hard cap: 18 qubits (~4 MiB).
 */

export interface ResourcePolicy {
  maxQubits: number;
  maxCircuitDepth: number;
  maxShots: number;
}

export const DEFAULT_RESOURCE_POLICY: ResourcePolicy = {
  maxQubits: 16,
  maxCircuitDepth: 256,
  maxShots: 100_000,
};

export const HARD_MAX_QUBITS = 18;

export interface StateVector {
  numQubits: number;
  size: number;
  re: Float64Array;
  im: Float64Array;
}

export type SimulatorGateOp =
  | { kind: 'single'; target: number; gateId: GateId; angleRad?: number }
  | { kind: 'cnot'; control: number; target: number }
  | { kind: 'cz'; control: number; target: number }
  | { kind: 'cp'; control: number; target: number; angleRad: number }
  | { kind: 'swap'; qA: number; qB: number }
  | { kind: 'toffoli'; control1: number; control2: number; target: number }
  | { kind: 'oracle_phase'; markedIndex: number }
  | { kind: 'diffusion' };

export type CircuitInstruction =
  | { id: string; kind: 'gate'; op: SimulatorGateOp; label?: string }
  | { id: string; kind: 'measure'; target: number; label?: string };

export interface CircuitSnapshot {
  stepIndex: number;
  label: string;
  isMeasurement: boolean;
  normSquared: number;
  topProbabilities: ReadonlyArray<{ index: number; bits: string; prob: number }>;
  measuredBit?: 0 | 1;
}

export interface CircuitExecutionResult {
  finalState: StateVector;
  normSquared: number;
  probabilities: Float64Array;
  snapshots: CircuitSnapshot[];
  classicalBits: Record<number, 0 | 1>;
  executionTimeMs: number;
}

export interface SamplingHistogramResult {
  shots: number;
  counts: Map<number, number>;
  topOutcomes: Array<{
    index: number;
    bits: string;
    count: number;
    frequency: number;
    theoreticalProb: number;
  }>;
}

export function estimateStateVectorBytes(numQubits: number): number {
  if (!Number.isInteger(numQubits) || numQubits < 1 || numQubits > 30) {
    return Number.POSITIVE_INFINITY;
  }
  return 2 * (1 << numQubits) * 8;
}

export function validateResourceRequest(params: {
  numQubits: number;
  circuitDepth?: number;
  shots?: number;
  policy?: ResourcePolicy;
}): void {
  const policy = params.policy ?? DEFAULT_RESOURCE_POLICY;
  const maxQ = Math.min(policy.maxQubits, HARD_MAX_QUBITS);

  if (!Number.isInteger(params.numQubits) || params.numQubits < 1) {
    throw new Error(`Qubit count must be a positive integer (got ${params.numQubits}).`);
  }
  if (params.numQubits > maxQ) {
    const estMB = (estimateStateVectorBytes(params.numQubits) / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Requested ${params.numQubits} qubits exceeds simulator limit of ${maxQ} qubits (~${estMB} MiB per vector). Reduce qubit count for responsive laptop execution.`,
    );
  }
  if (params.circuitDepth !== undefined) {
    if (!Number.isInteger(params.circuitDepth) || params.circuitDepth < 0) {
      throw new Error(`Invalid circuit depth ${params.circuitDepth}.`);
    }
    if (params.circuitDepth > policy.maxCircuitDepth) {
      throw new Error(
        `Circuit depth ${params.circuitDepth} exceeds configured limit of ${policy.maxCircuitDepth} instructions.`,
      );
    }
  }
  if (params.shots !== undefined) {
    if (
      !Number.isInteger(params.shots) ||
      params.shots < 1 ||
      params.shots > policy.maxShots
    ) {
      throw new Error(
        `Shot count must be an integer between 1 and ${policy.maxShots} (got ${params.shots}).`,
      );
    }
  }
}

export function indexToBitString(index: number, numQubits: number): string {
  return index.toString(2).padStart(numQubits, '0');
}

export function createZeroStateVector(
  numQubits: number,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): StateVector {
  validateResourceRequest({ numQubits, policy });
  const size = 1 << numQubits;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  re[0] = 1;
  return { numQubits, size, re, im };
}

export function createBasisStateVector(
  numQubits: number,
  basisIndex: number,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): StateVector {
  validateResourceRequest({ numQubits, policy });
  const size = 1 << numQubits;
  if (!Number.isInteger(basisIndex) || basisIndex < 0 || basisIndex >= size) {
    throw new Error(
      `Basis index ${basisIndex} out of range [0, ${size - 1}] for ${numQubits} qubits.`,
    );
  }
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  re[basisIndex] = 1;
  return { numQubits, size, re, im };
}

export function cloneStateVector(sv: StateVector): StateVector {
  return {
    numQubits: sv.numQubits,
    size: sv.size,
    re: new Float64Array(sv.re),
    im: new Float64Array(sv.im),
  };
}

export function computeStateNormSquared(sv: StateVector): number {
  let sum = 0;
  for (let i = 0; i < sv.size; i++) {
    sum += sv.re[i] * sv.re[i] + sv.im[i] * sv.im[i];
  }
  return sum;
}

export function validateStateVector(sv: StateVector, tolerance: number = 1e-7): void {
  if (!Number.isInteger(sv.numQubits) || sv.numQubits < 1 || sv.numQubits > HARD_MAX_QUBITS) {
    throw new Error(`Invalid StateVector numQubits: ${sv.numQubits}.`);
  }
  const expectedSize = 1 << sv.numQubits;
  if (
    sv.size !== expectedSize ||
    sv.re.length !== expectedSize ||
    sv.im.length !== expectedSize
  ) {
    throw new Error(
      `StateVector dimension mismatch: expected ${expectedSize} for ${sv.numQubits} qubits.`,
    );
  }
  let norm2 = 0;
  for (let i = 0; i < sv.size; i++) {
    const r = sv.re[i];
    const m = sv.im[i];
    if (!Number.isFinite(r) || !Number.isFinite(m)) {
      throw new Error(`Non-finite amplitude at basis index ${i}.`);
    }
    norm2 += r * r + m * m;
  }
  if (Math.abs(norm2 - 1) > tolerance) {
    throw new Error(
      `StateVector is not normalized: Σ|a_x|² = ${norm2.toFixed(8)} (expected 1 ± ${tolerance}).`,
    );
  }
}

export function normalizeStateVectorInPlace(sv: StateVector): void {
  const norm2 = computeStateNormSquared(sv);
  if (!Number.isFinite(norm2) || norm2 <= 1e-15) {
    throw new Error('Cannot normalize zero-norm or non-finite state vector.');
  }
  const inv = 1 / Math.sqrt(norm2);
  for (let i = 0; i < sv.size; i++) {
    sv.re[i] *= inv;
    sv.im[i] *= inv;
  }
}

export function stateVectorInnerProduct(
  a: StateVector,
  b: StateVector,
): { re: number; im: number } {
  if (a.size !== b.size) {
    throw new Error(`Inner product dimension mismatch (${a.size} vs ${b.size}).`);
  }
  let re = 0;
  let im = 0;
  for (let i = 0; i < a.size; i++) {
    // conj(a[i]) * b[i]
    re += a.re[i] * b.re[i] + a.im[i] * b.im[i];
    im += a.re[i] * b.im[i] - a.im[i] * b.re[i];
  }
  return { re, im };
}

export function areStateVectorsEquivalentUpToGlobalPhase(
  a: StateVector,
  b: StateVector,
  tolerance: number = 1e-6,
): boolean {
  validateStateVector(a, 1e-5);
  validateStateVector(b, 1e-5);
  const ip = stateVectorInnerProduct(a, b);
  const mag = Math.hypot(ip.re, ip.im);
  return Math.abs(mag - 1) <= tolerance;
}

function assertQubitIndex(q: number, numQubits: number, role: string): void {
  if (!Number.isInteger(q) || q < 1 || q > numQubits) {
    throw new Error(
      `${role} index ${q} is invalid for ${numQubits}-qubit register (expected 1..${numQubits}).`,
    );
  }
}

function bitMask(q: number, numQubits: number): number {
  return 1 << (numQubits - q);
}

/**
 * Applies a gate operation directly in-place on `sv` in O(2^n) time.
 */
export function applyGateInPlace(sv: StateVector, op: SimulatorGateOp): void {
  const n = sv.numQubits;
  const re = sv.re;
  const im = sv.im;

  switch (op.kind) {
    case 'single': {
      assertQubitIndex(op.target, n, 'Target');
      if (op.angleRad !== undefined && !Number.isFinite(op.angleRad)) {
        throw new Error(`Rotation angle must be finite (got ${op.angleRad}).`);
      }
      const U = createGateMatrix(op.gateId, op.angleRad ?? Math.PI / 2);
      const u00r = U[0][0].re, u00i = U[0][0].im;
      const u01r = U[0][1].re, u01i = U[0][1].im;
      const u10r = U[1][0].re, u10i = U[1][0].im;
      const u11r = U[1][1].re, u11i = U[1][1].im;

      const mask = bitMask(op.target, n);
      for (let i = 0; i < sv.size; i++) {
        if ((i & mask) === 0) {
          const j = i | mask;
          const a0r = re[i], a0i = im[i];
          const a1r = re[j], a1i = im[j];
          re[i] = u00r * a0r - u00i * a0i + (u01r * a1r - u01i * a1i);
          im[i] = u00r * a0i + u00i * a0r + (u01r * a1i + u01i * a1r);
          re[j] = u10r * a0r - u10i * a0i + (u11r * a1r - u11i * a1i);
          im[j] = u10r * a0i + u10i * a0r + (u11r * a1i + u11i * a1r);
        }
      }
      return;
    }

    case 'cnot': {
      assertQubitIndex(op.control, n, 'Control');
      assertQubitIndex(op.target, n, 'Target');
      if (op.control === op.target) {
        throw new Error('CNOT control and target must be distinct qubits.');
      }
      const cMask = bitMask(op.control, n);
      const tMask = bitMask(op.target, n);
      for (let i = 0; i < sv.size; i++) {
        if ((i & cMask) !== 0 && (i & tMask) === 0) {
          const j = i | tMask;
          const tr = re[i], ti = im[i];
          re[i] = re[j];
          im[i] = im[j];
          re[j] = tr;
          im[j] = ti;
        }
      }
      return;
    }

    case 'cz': {
      assertQubitIndex(op.control, n, 'Control');
      assertQubitIndex(op.target, n, 'Target');
      if (op.control === op.target) {
        throw new Error('CZ control and target must be distinct qubits.');
      }
      const cMask = bitMask(op.control, n);
      const tMask = bitMask(op.target, n);
      for (let i = 0; i < sv.size; i++) {
        if ((i & cMask) !== 0 && (i & tMask) !== 0) {
          re[i] = -re[i];
          im[i] = -im[i];
        }
      }
      return;
    }

    case 'cp': {
      assertQubitIndex(op.control, n, 'Control');
      assertQubitIndex(op.target, n, 'Target');
      if (op.control === op.target) {
        throw new Error('Controlled-phase control and target must be distinct qubits.');
      }
      if (!Number.isFinite(op.angleRad)) {
        throw new Error(`Controlled-phase angle must be finite (got ${op.angleRad}).`);
      }
      const cMask = bitMask(op.control, n);
      const tMask = bitMask(op.target, n);
      const cr = Math.cos(op.angleRad);
      const ci = Math.sin(op.angleRad);
      for (let i = 0; i < sv.size; i++) {
        if ((i & cMask) !== 0 && (i & tMask) !== 0) {
          const ar = re[i], ai = im[i];
          re[i] = cr * ar - ci * ai;
          im[i] = cr * ai + ci * ar;
        }
      }
      return;
    }

    case 'swap': {
      assertQubitIndex(op.qA, n, 'SWAP qubit A');
      assertQubitIndex(op.qB, n, 'SWAP qubit B');
      if (op.qA === op.qB) {
        throw new Error('SWAP qubits must be distinct.');
      }
      const mA = bitMask(op.qA, n);
      const mB = bitMask(op.qB, n);
      for (let i = 0; i < sv.size; i++) {
        if ((i & mA) === 0 && (i & mB) !== 0) {
          const j = (i | mA) & ~mB;
          const tr = re[i], ti = im[i];
          re[i] = re[j];
          im[i] = im[j];
          re[j] = tr;
          im[j] = ti;
        }
      }
      return;
    }

    case 'toffoli': {
      assertQubitIndex(op.control1, n, 'Toffoli control 1');
      assertQubitIndex(op.control2, n, 'Toffoli control 2');
      assertQubitIndex(op.target, n, 'Toffoli target');
      if (
        op.control1 === op.control2 ||
        op.control1 === op.target ||
        op.control2 === op.target
      ) {
        throw new Error('Toffoli controls and target must all be distinct.');
      }
      const m1 = bitMask(op.control1, n);
      const m2 = bitMask(op.control2, n);
      const mT = bitMask(op.target, n);
      for (let i = 0; i < sv.size; i++) {
        if ((i & m1) !== 0 && (i & m2) !== 0 && (i & mT) === 0) {
          const j = i | mT;
          const tr = re[i], ti = im[i];
          re[i] = re[j];
          im[i] = im[j];
          re[j] = tr;
          im[j] = ti;
        }
      }
      return;
    }

    case 'oracle_phase': {
      if (
        !Number.isInteger(op.markedIndex) ||
        op.markedIndex < 0 ||
        op.markedIndex >= sv.size
      ) {
        throw new Error(
          `Oracle markedIndex ${op.markedIndex} out of range [0, ${sv.size - 1}].`,
        );
      }
      re[op.markedIndex] = -re[op.markedIndex];
      im[op.markedIndex] = -im[op.markedIndex];
      return;
    }

    case 'diffusion': {
      // D = 2|s⟩⟨s| - I acts as a_x <- 2*mean(a) - a_x in O(2^n) without matrix allocation
      let sumRe = 0;
      let sumIm = 0;
      for (let i = 0; i < sv.size; i++) {
        sumRe += re[i];
        sumIm += im[i];
      }
      const twoMeanRe = (2 * sumRe) / sv.size;
      const twoMeanIm = (2 * sumIm) / sv.size;
      for (let i = 0; i < sv.size; i++) {
        re[i] = twoMeanRe - re[i];
        im[i] = twoMeanIm - im[i];
      }
      return;
    }
  }
}

export function formatSimulatorOpLabel(op: SimulatorGateOp): string {
  switch (op.kind) {
    case 'single': {
      if (op.angleRad !== undefined && (op.gateId === 'RX' || op.gateId === 'RY' || op.gateId === 'RZ')) {
        const deg = Math.round((op.angleRad * 180) / Math.PI);
        return `${op.gateId}(${deg}°) q${op.target}`;
      }
      return `${op.gateId} q${op.target}`;
    }
    case 'cnot':
      return `CNOT q${op.control}→q${op.target}`;
    case 'cz':
      return `CZ q${op.control},q${op.target}`;
    case 'cp': {
      const deg = Math.round((op.angleRad * 180) / Math.PI);
      return `CP(${deg}°) q${op.control},q${op.target}`;
    }
    case 'swap':
      return `SWAP q${op.qA},q${op.qB}`;
    case 'toffoli':
      return `CCNOT q${op.control1},q${op.control2}→q${op.target}`;
    case 'oracle_phase':
      return `O_f(|${op.markedIndex}⟩)`;
    case 'diffusion':
      return 'Diffusion D';
  }
}

export function computeProbabilities(sv: StateVector): Float64Array {
  const probs = new Float64Array(sv.size);
  for (let i = 0; i < sv.size; i++) {
    probs[i] = sv.re[i] * sv.re[i] + sv.im[i] * sv.im[i];
  }
  return probs;
}

export function computeTopProbabilities(
  sv: StateVector,
  limit: number = 16,
): Array<{ index: number; bits: string; prob: number }> {
  const items: Array<{ index: number; bits: string; prob: number }> = [];
  for (let i = 0; i < sv.size; i++) {
    const prob = sv.re[i] * sv.re[i] + sv.im[i] * sv.im[i];
    if (prob > 1e-9 || sv.size <= limit) {
      items.push({ index: i, bits: indexToBitString(i, sv.numQubits), prob });
    }
  }
  if (items.length > limit) {
    items.sort((a, b) => b.prob - a.prob);
    return items.slice(0, limit);
  }
  return items;
}

export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function measureQubitInPlace(
  sv: StateVector,
  target: number,
  seed?: number,
): 0 | 1 {
  assertQubitIndex(target, sv.numQubits, 'Measurement target');
  const mask = bitMask(target, sv.numQubits);
  let p0 = 0;
  for (let i = 0; i < sv.size; i++) {
    if ((i & mask) === 0) {
      p0 += sv.re[i] * sv.re[i] + sv.im[i] * sv.im[i];
    }
  }
  const rng = seed !== undefined ? createMulberry32(seed) : () => Math.random();
  const outcome: 0 | 1 = rng() < p0 ? 0 : 1;

  for (let i = 0; i < sv.size; i++) {
    const bit = (i & mask) !== 0 ? 1 : 0;
    if (bit !== outcome) {
      sv.re[i] = 0;
      sv.im[i] = 0;
    }
  }
  normalizeStateVectorInPlace(sv);
  return outcome;
}

export function sampleStateVector(
  sv: StateVector,
  shots: number,
  seed?: number,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): SamplingHistogramResult {
  validateResourceRequest({ numQubits: sv.numQubits, shots, policy });
  validateStateVector(sv, 1e-6);

  const probs = computeProbabilities(sv);
  const cdf = new Float64Array(sv.size);
  let acc = 0;
  for (let i = 0; i < sv.size; i++) {
    acc += probs[i];
    cdf[i] = acc;
  }
  cdf[sv.size - 1] = 1;

  const rng = seed !== undefined ? createMulberry32(seed) : () => Math.random();
  const counts = new Map<number, number>();

  for (let s = 0; s < shots; s++) {
    const r = rng();
    // Binary search CDF for O(log N) per shot
    let lo = 0;
    let hi = sv.size - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (r < cdf[mid]) hi = mid;
      else lo = mid + 1;
    }
    counts.set(lo, (counts.get(lo) ?? 0) + 1);
  }

  const topOutcomes = Array.from(counts.entries())
    .map(([index, count]) => ({
      index,
      bits: indexToBitString(index, sv.numQubits),
      count,
      frequency: count / shots,
      theoreticalProb: probs[index],
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 16);

  return { shots, counts, topOutcomes };
}

export function executeQuantumCircuit(params: {
  numQubits: number;
  initialBasisIndex?: number;
  initialState?: StateVector;
  instructions: ReadonlyArray<CircuitInstruction>;
  captureSnapshots?: boolean;
  seed?: number;
  policy?: ResourcePolicy;
}): CircuitExecutionResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const policy = params.policy ?? DEFAULT_RESOURCE_POLICY;
  validateResourceRequest({
    numQubits: params.numQubits,
    circuitDepth: params.instructions.length,
    policy,
  });

  const sv = params.initialState
    ? cloneStateVector(params.initialState)
    : createBasisStateVector(
        params.numQubits,
        params.initialBasisIndex ?? 0,
        policy,
      );
  validateStateVector(sv, 1e-6);

  const captureSnapshots = params.captureSnapshots ?? true;
  const snapshots: CircuitSnapshot[] = [];
  const classicalBits: Record<number, 0 | 1> = {};

  if (captureSnapshots) {
    snapshots.push({
      stepIndex: -1,
      label: 'Initial State',
      isMeasurement: false,
      normSquared: computeStateNormSquared(sv),
      topProbabilities: computeTopProbabilities(sv, 8),
    });
  }

  for (let i = 0; i < params.instructions.length; i++) {
    const instr = params.instructions[i];
    if (instr.kind === 'measure') {
      const bitSeed = params.seed !== undefined ? params.seed + i : undefined;
      const outcome = measureQubitInPlace(sv, instr.target, bitSeed);
      classicalBits[instr.target] = outcome;
      if (captureSnapshots) {
        snapshots.push({
          stepIndex: i,
          label: instr.label ?? `Measure q${instr.target}`,
          isMeasurement: true,
          normSquared: computeStateNormSquared(sv),
          topProbabilities: computeTopProbabilities(sv, 8),
          measuredBit: outcome,
        });
      }
    } else {
      applyGateInPlace(sv, instr.op);
      if (captureSnapshots) {
        snapshots.push({
          stepIndex: i,
          label: instr.label ?? formatSimulatorOpLabel(instr.op),
          isMeasurement: false,
          normSquared: computeStateNormSquared(sv),
          topProbabilities: computeTopProbabilities(sv, 8),
        });
      }
    }
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    finalState: sv,
    normSquared: computeStateNormSquared(sv),
    probabilities: computeProbabilities(sv),
    snapshots,
    classicalBits,
    executionTimeMs: Math.max(0, t1 - t0),
  };
}
