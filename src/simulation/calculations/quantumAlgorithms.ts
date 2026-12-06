import {
  areStateVectorsEquivalentUpToGlobalPhase,
  cloneStateVector,
  createBasisStateVector,
  createZeroStateVector,
  DEFAULT_RESOURCE_POLICY,
  executeQuantumCircuit,
  indexToBitString,
  sampleStateVector,
  type CircuitExecutionResult,
  type CircuitInstruction,
  type ResourcePolicy,
  type SamplingHistogramResult,
  type StateVector,
} from './quantumSimulator';

/* ============================================================================
 * ALGORITHM A: DEUTSCH ALGORITHM
 * ============================================================================ */

export type DeutschFunctionId =
  | 'constant-0'
  | 'constant-1'
  | 'balanced-id'
  | 'balanced-not';

export interface DeutschResult {
  functionId: DeutschFunctionId;
  truthTable: ReadonlyArray<{ x: 0 | 1; fx: 0 | 1 }>;
  instructions: CircuitInstruction[];
  execution: CircuitExecutionResult;
  pQubit1Zero: number;
  pQubit1One: number;
  classification: 'constant' | 'balanced';
}

export function getDeutschTruthTable(
  fnId: DeutschFunctionId,
): ReadonlyArray<{ x: 0 | 1; fx: 0 | 1 }> {
  switch (fnId) {
    case 'constant-0':
      return [
        { x: 0, fx: 0 },
        { x: 1, fx: 0 },
      ];
    case 'constant-1':
      return [
        { x: 0, fx: 1 },
        { x: 1, fx: 1 },
      ];
    case 'balanced-id':
      return [
        { x: 0, fx: 0 },
        { x: 1, fx: 1 },
      ];
    case 'balanced-not':
      return [
        { x: 0, fx: 1 },
        { x: 1, fx: 0 },
      ];
  }
}

export function buildDeutschCircuit(
  fnId: DeutschFunctionId,
): CircuitInstruction[] {
  const instructions: CircuitInstruction[] = [
    { id: 'd-x2', kind: 'gate', op: { kind: 'single', target: 2, gateId: 'X' } },
    { id: 'd-h1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
    { id: 'd-h2', kind: 'gate', op: { kind: 'single', target: 2, gateId: 'H' } },
  ];

  // Single oracle query U_f |x, y⟩ = |x, y ⊕ f(x)⟩
  if (fnId === 'constant-0') {
    instructions.push({
      id: 'd-uf-id',
      kind: 'gate',
      op: { kind: 'single', target: 2, gateId: 'I' },
      label: 'U_f (const 0)',
    });
  } else if (fnId === 'constant-1') {
    instructions.push({
      id: 'd-uf-x',
      kind: 'gate',
      op: { kind: 'single', target: 2, gateId: 'X' },
      label: 'U_f (const 1)',
    });
  } else if (fnId === 'balanced-id') {
    instructions.push({
      id: 'd-uf-cnot',
      kind: 'gate',
      op: { kind: 'cnot', control: 1, target: 2 },
      label: 'U_f (x)',
    });
  } else {
    instructions.push(
      {
        id: 'd-uf-prex',
        kind: 'gate',
        op: { kind: 'single', target: 1, gateId: 'X' },
        label: 'U_f pre-X',
      },
      {
        id: 'd-uf-cnot',
        kind: 'gate',
        op: { kind: 'cnot', control: 1, target: 2 },
        label: 'U_f (¬x)',
      },
      {
        id: 'd-uf-postx',
        kind: 'gate',
        op: { kind: 'single', target: 1, gateId: 'X' },
        label: 'U_f post-X',
      },
    );
  }

  instructions.push({
    id: 'd-final-h1',
    kind: 'gate',
    op: { kind: 'single', target: 1, gateId: 'H' },
  });

  return instructions;
}

export function runDeutschAlgorithm(fnId: DeutschFunctionId): DeutschResult {
  const instructions = buildDeutschCircuit(fnId);
  const execution = executeQuantumCircuit({
    numQubits: 2,
    initialBasisIndex: 0,
    instructions,
    captureSnapshots: true,
  });
  const p = execution.probabilities;
  // Qubit 1 = 0 corresponds to basis indices 0 (|00⟩) and 1 (|01⟩)
  const pQubit1Zero = p[0] + p[1];
  const pQubit1One = p[2] + p[3];
  const classification = pQubit1Zero >= pQubit1One ? 'constant' : 'balanced';

  return {
    functionId: fnId,
    truthTable: getDeutschTruthTable(fnId),
    instructions,
    execution,
    pQubit1Zero,
    pQubit1One,
    classification,
  };
}

/* ============================================================================
 * ALGORITHM B: BERNSTEIN–VAZIRANI
 * ============================================================================ */

export interface BernsteinVaziraniResult {
  hiddenBits: string;
  inputQubits: number;
  totalQubits: number;
  instructions: CircuitInstruction[];
  execution: CircuitExecutionResult;
  recoveredBits: string;
  exactTargetProbability: number;
  sampling: SamplingHistogramResult;
  truthTableSample: ReadonlyArray<{ x: string; fx: 0 | 1 }>;
}

export function validateHiddenBitString(
  hiddenBits: string,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): void {
  if (!/^[01]+$/.test(hiddenBits)) {
    throw new Error(
      `Hidden bit string must contain only '0' and '1' (got "${hiddenBits}").`,
    );
  }
  const totalQubits = hiddenBits.length + 1;
  if (totalQubits > policy.maxQubits) {
    throw new Error(
      `Bernstein–Vazirani requires ${totalQubits} qubits (${hiddenBits.length} input + 1 auxiliary), exceeding limit ${policy.maxQubits}.`,
    );
  }
}

export function buildBernsteinVaziraniCircuit(
  hiddenBits: string,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): CircuitInstruction[] {
  validateHiddenBitString(hiddenBits, policy);
  const n = hiddenBits.length;
  const aux = n + 1;
  const instructions: CircuitInstruction[] = [
    {
      id: 'bv-aux-x',
      kind: 'gate',
      op: { kind: 'single', target: aux, gateId: 'X' },
    },
  ];

  for (let q = 1; q <= aux; q++) {
    instructions.push({
      id: `bv-h-init-${q}`,
      kind: 'gate',
      op: { kind: 'single', target: q, gateId: 'H' },
    });
  }

  // Oracle U_f: CNOT from input bit i (where s_i = 1) to auxiliary qubit
  let hasCnot = false;
  for (let i = 0; i < n; i++) {
    if (hiddenBits[i] === '1') {
      hasCnot = true;
      instructions.push({
        id: `bv-oracle-${i + 1}`,
        kind: 'gate',
        op: { kind: 'cnot', control: i + 1, target: aux },
        label: `U_f CNOT q${i + 1}→q${aux}`,
      });
    }
  }
  if (!hasCnot) {
    instructions.push({
      id: 'bv-oracle-zero',
      kind: 'gate',
      op: { kind: 'single', target: aux, gateId: 'I' },
      label: 'U_f (s=0…0)',
    });
  }

  for (let q = 1; q <= n; q++) {
    instructions.push({
      id: `bv-h-final-${q}`,
      kind: 'gate',
      op: { kind: 'single', target: q, gateId: 'H' },
    });
  }

  return instructions;
}

export function runBernsteinVaziraniAlgorithm(
  hiddenBits: string,
  shots: number = 1000,
  seed: number = 42,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): BernsteinVaziraniResult {
  const instructions = buildBernsteinVaziraniCircuit(hiddenBits, policy);
  const n = hiddenBits.length;
  const totalQubits = n + 1;

  const execution = executeQuantumCircuit({
    numQubits: totalQubits,
    initialBasisIndex: 0,
    instructions,
    captureSnapshots: totalQubits <= 6,
    policy,
  });

  // Marginal probability that the first n qubits equal hiddenBits (aux can be 0 or 1)
  const targetPrefixInt = Number.parseInt(hiddenBits, 2);
  const idx0 = (targetPrefixInt << 1) | 0;
  const idx1 = (targetPrefixInt << 1) | 1;
  const exactTargetProbability =
    execution.probabilities[idx0] + execution.probabilities[idx1];

  const sampling = sampleStateVector(
    execution.finalState,
    shots,
    seed,
    policy,
  );
  const topFullBits = sampling.topOutcomes[0]?.bits ?? ''.padStart(totalQubits, '0');
  const recoveredBits = topFullBits.slice(0, n);

  const truthTableSample: Array<{ x: string; fx: 0 | 1 }> = [];
  if (n <= 4) {
    const count = 1 << n;
    for (let x = 0; x < count; x++) {
      const xb = indexToBitString(x, n);
      let parity = 0;
      for (let i = 0; i < n; i++) {
        if (xb[i] === '1' && hiddenBits[i] === '1') parity ^= 1;
      }
      truthTableSample.push({ x: xb, fx: parity as 0 | 1 });
    }
  }

  return {
    hiddenBits,
    inputQubits: n,
    totalQubits,
    instructions,
    execution,
    recoveredBits,
    exactTargetProbability,
    sampling,
    truthTableSample,
  };
}

/* ============================================================================
 * ALGORITHM C: GROVER SEARCH
 * ============================================================================ */

export interface GroverResult {
  numQubits: number;
  searchSpaceSize: number;
  markedIndex: number;
  markedBits: string;
  iterations: number;
  recommendedIterations: number;
  instructions: CircuitInstruction[];
  execution: CircuitExecutionResult;
  simulatedSuccessProb: number;
  theoreticalSuccessProb: number;
  discrepancy: number;
  iterationCurve: ReadonlyArray<{
    r: number;
    simulatedProb: number;
    theoreticalProb: number;
  }>;
  sampling: SamplingHistogramResult;
}

export function computeGroverTheoreticalSuccess(
  numQubits: number,
  iterations: number,
): number {
  const N = 1 << numQubits;
  const theta = Math.asin(1 / Math.sqrt(N));
  const amp = Math.sin((2 * iterations + 1) * theta);
  return amp * amp;
}

export function recommendedGroverIterations(numQubits: number): number {
  const N = 1 << numQubits;
  return Math.max(1, Math.floor((Math.PI / 4) * Math.sqrt(N)));
}

export function buildGroverCircuit(
  numQubits: number,
  markedIndex: number,
  iterations: number,
): CircuitInstruction[] {
  const instructions: CircuitInstruction[] = [];
  for (let q = 1; q <= numQubits; q++) {
    instructions.push({
      id: `gr-h-${q}`,
      kind: 'gate',
      op: { kind: 'single', target: q, gateId: 'H' },
    });
  }
  for (let r = 1; r <= iterations; r++) {
    instructions.push(
      {
        id: `gr-oracle-${r}`,
        kind: 'gate',
        op: { kind: 'oracle_phase', markedIndex },
        label: `Oracle #${r}`,
      },
      {
        id: `gr-diff-${r}`,
        kind: 'gate',
        op: { kind: 'diffusion' },
        label: `Diffusion #${r}`,
      },
    );
  }
  return instructions;
}

export function runGroverSearch(
  numQubits: number,
  markedIndex: number,
  iterations: number,
  shots: number = 1000,
  seed: number = 42,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): GroverResult {
  if (!Number.isInteger(iterations) || iterations < 0 || iterations > 64) {
    throw new Error(`Grover iterations must be an integer in [0, 64] (got ${iterations}).`);
  }
  const instructions = buildGroverCircuit(numQubits, markedIndex, iterations);
  const execution = executeQuantumCircuit({
    numQubits,
    initialBasisIndex: 0,
    instructions,
    captureSnapshots: true,
    policy,
  });

  const simulatedSuccessProb = execution.probabilities[markedIndex];
  const theoreticalSuccessProb = computeGroverTheoreticalSuccess(
    numQubits,
    iterations,
  );
  const discrepancy = Math.abs(simulatedSuccessProb - theoreticalSuccessProb);

  // Build amplitude amplification curve from 0..maxCurveR
  const rec = recommendedGroverIterations(numQubits);
  const maxCurveR = Math.max(iterations, rec + 2, 4);
  const curveInstructions = buildGroverCircuit(numQubits, markedIndex, maxCurveR);
  const curveExec = executeQuantumCircuit({
    numQubits,
    initialBasisIndex: 0,
    instructions: curveInstructions,
    captureSnapshots: true,
    policy,
  });

  const iterationCurve: Array<{
    r: number;
    simulatedProb: number;
    theoreticalProb: number;
  }> = [];

  // Snapshot index after initial H^{\otimes n}: numQubits
  // After iteration r: numQubits + 2*r
  // Note: snapshot 0 is Initial State, snapshot numQubits is after H^{\otimes n}
  const initSnap = curveExec.snapshots[numQubits];
  if (initSnap) {
    // Re-read marked prob from a quick state run for exact r curve
    for (let r = 0; r <= maxCurveR; r++) {
      const subExec = executeQuantumCircuit({
        numQubits,
        initialBasisIndex: 0,
        instructions: buildGroverCircuit(numQubits, markedIndex, r),
        captureSnapshots: false,
        policy,
      });
      iterationCurve.push({
        r,
        simulatedProb: subExec.probabilities[markedIndex],
        theoreticalProb: computeGroverTheoreticalSuccess(numQubits, r),
      });
    }
  }

  const sampling = sampleStateVector(
    execution.finalState,
    shots,
    seed,
    policy,
  );

  return {
    numQubits,
    searchSpaceSize: 1 << numQubits,
    markedIndex,
    markedBits: indexToBitString(markedIndex, numQubits),
    iterations,
    recommendedIterations: rec,
    instructions,
    execution,
    simulatedSuccessProb,
    theoreticalSuccessProb,
    discrepancy,
    iterationCurve,
    sampling,
  };
}

/* ============================================================================
 * ALGORITHM D: QUANTUM FOURIER TRANSFORM (QFT & INVERSE QFT)
 * ============================================================================ */

export type QftPreset = 'basis' | 'uniform' | 'complex';

export interface QftAmplitudeRow {
  index: number;
  bits: string;
  inRe: number;
  inIm: number;
  inProb: number;
  outRe: number;
  outIm: number;
  outProb: number;
  outMag: number;
  outPhaseRad: number;
}

export interface QftResult {
  numQubits: number;
  inverse: boolean;
  applyInverseAfter: boolean;
  instructions: CircuitInstruction[];
  inputState: StateVector;
  outputState: StateVector;
  rows: QftAmplitudeRow[];
  dftMaxError: number | null;
  roundTripEquivalent: boolean | null;
  normSquared: number;
}

export function buildQftCircuit(
  numQubits: number,
  inverse: boolean = false,
): CircuitInstruction[] {
  const forward: CircuitInstruction[] = [];
  for (let j = 1; j <= numQubits; j++) {
    forward.push({
      id: `qft-h-${j}`,
      kind: 'gate',
      op: { kind: 'single', target: j, gateId: 'H' },
    });
    for (let k = j + 1; k <= numQubits; k++) {
      const m = k - j + 1;
      const angle = (2 * Math.PI) / (1 << m);
      forward.push({
        id: `qft-cp-${j}-${k}`,
        kind: 'gate',
        op: { kind: 'cp', control: k, target: j, angleRad: angle },
      });
    }
  }

  // Bit-reversal SWAPs to match QFT|x⟩ = (1/√N) Σ_y e^{2πixy/N}|y⟩
  const half = Math.floor(numQubits / 2);
  for (let j = 1; j <= half; j++) {
    forward.push({
      id: `qft-swap-${j}`,
      kind: 'gate',
      op: { kind: 'swap', qA: j, qB: numQubits - j + 1 },
    });
  }

  if (!inverse) return forward;

  // Inverse QFT is the exact reverse sequence with negated CP phases
  return [...forward].reverse().map((instr, idx) => {
    if (instr.kind === 'gate' && instr.op.kind === 'cp') {
      return {
        ...instr,
        id: `iqft-cp-${idx}`,
        op: { ...instr.op, angleRad: -instr.op.angleRad },
      };
    }
    return { ...instr, id: `iqft-${idx}` };
  });
}

/**
 * Direct O(N²) Discrete Fourier Transform matching QFT|x⟩ = (1/√N) Σ_y e^{2πixy/N}|y⟩.
 */
export function computeDirectDft(
  input: StateVector,
  inverse: boolean = false,
): StateVector {
  const N = input.size;
  const invSqrtN = 1 / Math.sqrt(N);
  const sign = inverse ? -1 : 1;
  const re = new Float64Array(N);
  const im = new Float64Array(N);

  for (let y = 0; y < N; y++) {
    let accRe = 0;
    let accIm = 0;
    for (let x = 0; x < N; x++) {
      const angle = (sign * 2 * Math.PI * x * y) / N;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const axRe = input.re[x];
      const axIm = input.im[x];
      accRe += axRe * c - axIm * s;
      accIm += axRe * s + axIm * c;
    }
    re[y] = accRe * invSqrtN;
    im[y] = accIm * invSqrtN;
  }

  return { numQubits: input.numQubits, size: N, re, im };
}

export function createQftPresetState(
  numQubits: number,
  preset: QftPreset,
  basisIndex: number = 1,
  policy: ResourcePolicy = DEFAULT_RESOURCE_POLICY,
): StateVector {
  if (preset === 'basis') {
    const safeIdx = Math.max(0, Math.min((1 << numQubits) - 1, basisIndex));
    return createBasisStateVector(numQubits, safeIdx, policy);
  }
  if (preset === 'uniform') {
    const hInst: CircuitInstruction[] = Array.from(
      { length: numQubits },
      (_, i) => ({
        id: `u-h-${i}`,
        kind: 'gate' as const,
        op: { kind: 'single' as const, target: i + 1, gateId: 'H' as const },
      }),
    );
    return executeQuantumCircuit({
      numQubits,
      initialBasisIndex: 0,
      instructions: hInst,
      captureSnapshots: false,
      policy,
    }).finalState;
  }
  // Complex superposition: H on all qubits + S on q1 + T on q_n
  const cInst: CircuitInstruction[] = [
    ...Array.from({ length: numQubits }, (_, i) => ({
      id: `c-h-${i}`,
      kind: 'gate' as const,
      op: { kind: 'single' as const, target: i + 1, gateId: 'H' as const },
    })),
    {
      id: 'c-s-1',
      kind: 'gate',
      op: { kind: 'single', target: 1, gateId: 'S' },
    },
    {
      id: 'c-t-n',
      kind: 'gate',
      op: { kind: 'single', target: numQubits, gateId: 'T' },
    },
  ];
  return executeQuantumCircuit({
    numQubits,
    initialBasisIndex: 0,
    instructions: cInst,
    captureSnapshots: false,
    policy,
  }).finalState;
}

export function runQftExperiment(params: {
  numQubits: number;
  preset: QftPreset;
  basisIndex?: number;
  inverse?: boolean;
  applyInverseAfter?: boolean;
  policy?: ResourcePolicy;
}): QftResult {
  const policy = params.policy ?? DEFAULT_RESOURCE_POLICY;
  const inputState = createQftPresetState(
    params.numQubits,
    params.preset,
    params.basisIndex ?? 1,
    policy,
  );
  const inverse = params.inverse ?? false;
  const applyInverseAfter = params.applyInverseAfter ?? false;

  const qftOps = buildQftCircuit(params.numQubits, inverse);
  const instructions = applyInverseAfter
    ? [...qftOps, ...buildQftCircuit(params.numQubits, !inverse)]
    : qftOps;

  const exec = executeQuantumCircuit({
    numQubits: params.numQubits,
    initialState: cloneStateVector(inputState),
    instructions,
    captureSnapshots: false,
    policy,
  });

  let dftMaxError: number | null = null;
  if (!applyInverseAfter && params.numQubits <= 6) {
    const direct = computeDirectDft(inputState, inverse);
    let maxErr = 0;
    for (let i = 0; i < exec.finalState.size; i++) {
      const err = Math.hypot(
        exec.finalState.re[i] - direct.re[i],
        exec.finalState.im[i] - direct.im[i],
      );
      if (err > maxErr) maxErr = err;
    }
    dftMaxError = maxErr;
  }

  const roundTripEquivalent = applyInverseAfter
    ? areStateVectorsEquivalentUpToGlobalPhase(inputState, exec.finalState)
    : null;

  const rows: QftAmplitudeRow[] = [];
  const rowLimit = Math.min(exec.finalState.size, 32);
  for (let i = 0; i < rowLimit; i++) {
    const inRe = inputState.re[i];
    const inIm = inputState.im[i];
    const outRe = exec.finalState.re[i];
    const outIm = exec.finalState.im[i];
    rows.push({
      index: i,
      bits: indexToBitString(i, params.numQubits),
      inRe,
      inIm,
      inProb: inRe * inRe + inIm * inIm,
      outRe,
      outIm,
      outProb: outRe * outRe + outIm * outIm,
      outMag: Math.hypot(outRe, outIm),
      outPhaseRad: Math.atan2(outIm, outRe),
    });
  }

  return {
    numQubits: params.numQubits,
    inverse,
    applyInverseAfter,
    instructions,
    inputState,
    outputState: exec.finalState,
    rows,
    dftMaxError,
    roundTripEquivalent,
    normSquared: exec.normSquared,
  };
}

export function createSimulatorZero(numQubits: number): StateVector {
  return createZeroStateVector(numQubits);
}
