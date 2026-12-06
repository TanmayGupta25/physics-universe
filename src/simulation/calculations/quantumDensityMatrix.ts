import {
  analyzeReducedDensityMatrix,
  createBellState,
  createTwoQubitGateMatrix,
  partialTraceQubit1,
  partialTraceQubit2,
  tensorProduct2x2,
  twoQubitStateToArray,
  validateTwoQubitState,
  type BellCorrelations,
  type BellStateId,
  type JointProbabilities,
  type Matrix2x2,
  type Matrix4x4,
  type ReducedStateAnalysis,
  type TwoQubitGateOp,
  type TwoQubitState,
} from './quantumEntanglement';
import {
  cAbs2,
  cAdd,
  cConj,
  cMul,
  cSub,
  complex,
  createGateMatrix,
  type Complex,
  type GateMatrix2x2,
} from './quantumInformation';

/**
 * General Two-Qubit Density Matrix & Kraus Quantum Noise Channel Engine.
 *
 * Conventions:
 * - Computational basis: (|00⟩, |01⟩, |10⟩, |11⟩).
 * - Qubit 1 is the first tensor factor; Qubit 2 is the second tensor factor.
 * - Depolarizing channel convention:
 *     E_dep(ρ) = (1 - p)ρ + (p/3)(XρX + YρY + ZρZ),  p ∈ [0, 1].
 */

export type NoiseChannelType =
  | 'bit-flip'
  | 'phase-flip'
  | 'depolarizing'
  | 'amplitude-damping';

export interface DensityMatrixAnalysis {
  trace: number;
  traceImag: number;
  hermiticityError: number;
  eigenvalues: readonly [number, number, number, number];
  isPositiveSemidefinite: boolean;
  purity: number;
  isPure: boolean;
  vonNeumannEntropyBits: number;
  jointProbabilities: JointProbabilities;
  reduced1: ReducedStateAnalysis;
  reduced2: ReducedStateAnalysis;
  pauliCorrelations: BellCorrelations;
}

const ZERO = complex(0, 0);
const ONE = complex(1, 0);
const SIGMA_Y_2X2: GateMatrix2x2 = createGateMatrix('Y');
const SIGMA_Y_TENSOR_Y = tensorProduct2x2(SIGMA_Y_2X2, SIGMA_Y_2X2);

export function createIdentity4x4(): Matrix4x4 {
  return [
    [ONE, ZERO, ZERO, ZERO],
    [ZERO, ONE, ZERO, ZERO],
    [ZERO, ZERO, ONE, ZERO],
    [ZERO, ZERO, ZERO, ONE],
  ];
}

export function createMaximallyMixed4x4(): Matrix4x4 {
  const q = complex(0.25, 0);
  return [
    [q, ZERO, ZERO, ZERO],
    [ZERO, q, ZERO, ZERO],
    [ZERO, ZERO, q, ZERO],
    [ZERO, ZERO, ZERO, q],
  ];
}

export function createDensityMatrixFromPureState(state: TwoQubitState): Matrix4x4 {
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

export function matrix4x4Adjoint(A: Matrix4x4): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i][j] = cConj(A[j][i]);
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Conjugate(A: Matrix4x4): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i][j] = cConj(A[i][j]);
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Multiply(A: Matrix4x4, B: Matrix4x4): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let acc = ZERO;
      for (let k = 0; k < 4; k++) {
        acc = cAdd(acc, cMul(A[i][k], B[k][j]));
      }
      out[i][j] = acc;
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Add(A: Matrix4x4, B: Matrix4x4): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i][j] = cAdd(A[i][j], B[i][j]);
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Sub(A: Matrix4x4, B: Matrix4x4): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i][j] = cSub(A[i][j], B[i][j]);
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Scale(A: Matrix4x4, scalar: number): Matrix4x4 {
  const out: Complex[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ZERO),
  );
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      out[i][j] = complex(A[i][j].re * scalar, A[i][j].im * scalar);
    }
  }
  return out as unknown as Matrix4x4;
}

export function matrix4x4Trace(A: Matrix4x4): Complex {
  let tr = ZERO;
  for (let i = 0; i < 4; i++) {
    tr = cAdd(tr, A[i][i]);
  }
  return tr;
}

export function computeHermiticityError4x4(A: Matrix4x4): number {
  let frob2 = 0;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const diff = cSub(A[i][j], cConj(A[j][i]));
      frob2 += cAbs2(diff);
    }
  }
  return Math.sqrt(frob2);
}

/**
 * Exact Jacobi Hermitian eigendecomposition for a 4×4 Hermitian matrix H.
 * Returns eigenvalues sorted descending and corresponding unitary eigenvector matrix V (columns).
 */
export function hermitianEigenDecomposition4x4(H: Matrix4x4): {
  eigenvalues: readonly [number, number, number, number];
  eigenvectors: Matrix4x4;
} {
  // Symmetrize numerically into mutable working matrix A = (H + H†)/2
  const A: Complex[][] = Array.from({ length: 4 }, (_, i) =>
    Array.from({ length: 4 }, (__, j) => {
      const avg = cAdd(H[i][j], cConj(H[j][i]));
      return complex(avg.re * 0.5, avg.im * 0.5);
    }),
  );

  // Initialize V = I4
  const V: Complex[][] = Array.from({ length: 4 }, (_, i) =>
    Array.from({ length: 4 }, (__, j) => (i === j ? ONE : ZERO)),
  );

  const maxSweeps = 40;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff2 = 0;
    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 4; q++) {
        const off2 = cAbs2(A[p][q]);
        if (off2 > maxOff2) maxOff2 = off2;
      }
    }
    if (maxOff2 < 1e-28) break;

    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 4; q++) {
        const apq = A[p][q];
        const mag = Math.sqrt(cAbs2(apq));
        if (mag < 1e-15) continue;

        // Phase factor e^{iφ} = apq / |apq| so that phase-rotated off-diagonal becomes real
        const phase = complex(apq.re / mag, apq.im / mag);
        const phaseConj = cConj(phase);

        const app = A[p][p].re;
        const aqq = A[q][q].re;
        const tau = (aqq - app) / (2 * mag);
        const t =
          tau >= 0
            ? 1 / (tau + Math.sqrt(1 + tau * tau))
            : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        // Unitary 2x2 Givens rotation G on indices (p, q):
        //   col p' = c * col p - s * phaseConj * col q
        //   col q' = s * phase * col p + c * col q
        // Applied as A' = G† A G, V' = V G
        const sPhase = complex(s * phase.re, s * phase.im);
        const sPhaseConj = complex(s * phaseConj.re, s * phaseConj.im);

        for (let r = 0; r < 4; r++) {
          if (r === p || r === q) continue;
          const arp = A[r][p];
          const arq = A[r][q];
          const newArp = cSub(
            complex(c * arp.re, c * arp.im),
            cMul(sPhaseConj, arq),
          );
          const newArq = cAdd(
            cMul(sPhase, arp),
            complex(c * arq.re, c * arq.im),
          );
          A[r][p] = newArp;
          A[p][r] = cConj(newArp);
          A[r][q] = newArq;
          A[q][r] = cConj(newArq);
        }

        A[p][p] = complex(app - t * mag, 0);
        A[q][q] = complex(aqq + t * mag, 0);
        A[p][q] = ZERO;
        A[q][p] = ZERO;

        for (let r = 0; r < 4; r++) {
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = cSub(
            complex(c * vrp.re, c * vrp.im),
            cMul(sPhaseConj, vrq),
          );
          V[r][q] = cAdd(
            cMul(sPhase, vrp),
            complex(c * vrq.re, c * vrq.im),
          );
        }
      }
    }
  }

  const pairs = [0, 1, 2, 3].map((idx) => ({
    val: A[idx][idx].re,
    idx,
  }));
  pairs.sort((a, b) => b.val - a.val);

  const sortedVals = pairs.map((p) => p.val) as unknown as readonly [
    number,
    number,
    number,
    number,
  ];
  const sortedVecs: Complex[][] = Array.from({ length: 4 }, (_, r) =>
    pairs.map((p) => V[r][p.idx]),
  );

  return {
    eigenvalues: sortedVals,
    eigenvectors: sortedVecs as unknown as Matrix4x4,
  };
}

export function validateDensityMatrix(
  rho: Matrix4x4,
  tolerance: number = 1e-8,
): void {
  if (!Array.isArray(rho) || rho.length !== 4) {
    throw new Error('Density matrix must be a 4×4 array.');
  }
  for (let i = 0; i < 4; i++) {
    if (!Array.isArray(rho[i]) || rho[i].length !== 4) {
      throw new Error(`Density matrix row ${i} must have length 4.`);
    }
    for (let j = 0; j < 4; j++) {
      const entry = rho[i][j];
      if (
        !entry ||
        !Number.isFinite(entry.re) ||
        !Number.isFinite(entry.im)
      ) {
        throw new Error(
          `Density matrix entry [${i}][${j}] must be finite.`,
        );
      }
    }
  }

  const hermErr = computeHermiticityError4x4(rho);
  if (hermErr > tolerance) {
    throw new Error(
      `Density matrix is not Hermitian: ||ρ − ρ†||_F = ${hermErr.toExponential(3)} > ${tolerance}.`,
    );
  }

  const tr = matrix4x4Trace(rho);
  if (Math.abs(tr.re - 1) > tolerance || Math.abs(tr.im) > tolerance) {
    throw new Error(
      `Density matrix must have unit trace (got ${tr.re.toFixed(8)} + ${tr.im.toFixed(8)}i).`,
    );
  }

  const { eigenvalues } = hermitianEigenDecomposition4x4(rho);
  const minEig = Math.min(...eigenvalues);
  if (minEig < -tolerance) {
    throw new Error(
      `Density matrix is not positive semidefinite: min eigenvalue = ${minEig.toExponential(3)}.`,
    );
  }
}

export function computeMatrixSqrt4x4(rho: Matrix4x4): Matrix4x4 {
  validateDensityMatrix(rho, 1e-7);
  const { eigenvalues, eigenvectors: V } = hermitianEigenDecomposition4x4(rho);
  const sqrtDiag: Complex[][] = Array.from({ length: 4 }, (_, i) =>
    Array.from({ length: 4 }, (__, j) =>
      i === j ? complex(Math.sqrt(Math.max(0, eigenvalues[i])), 0) : ZERO,
    ),
  );
  const Vdag = matrix4x4Adjoint(V);
  return matrix4x4Multiply(
    matrix4x4Multiply(V, sqrtDiag as unknown as Matrix4x4),
    Vdag,
  );
}

export function analyzeDensityMatrix(rho: Matrix4x4): DensityMatrixAnalysis {
  validateDensityMatrix(rho, 1e-7);
  const tr = matrix4x4Trace(rho);
  const hermiticityError = computeHermiticityError4x4(rho);
  const { eigenvalues } = hermitianEigenDecomposition4x4(rho);
  const minEig = Math.min(...eigenvalues);
  const isPositiveSemidefinite = minEig >= -1e-8;

  const rhoSq = matrix4x4Multiply(rho, rho);
  const purity = matrix4x4Trace(rhoSq).re;
  const isPure = Math.abs(purity - 1) < 1e-5;

  const term = (lam: number): number => {
    if (lam <= 1e-12) return 0;
    return -lam * Math.log2(lam);
  };
  const vonNeumannEntropyBits = Math.max(
    0,
    eigenvalues.reduce((acc, lam) => acc + term(lam), 0),
  );

  const jointProbabilities: JointProbabilities = {
    p00: Math.max(0, rho[0][0].re),
    p01: Math.max(0, rho[1][1].re),
    p10: Math.max(0, rho[2][2].re),
    p11: Math.max(0, rho[3][3].re),
  };

  const reduced1 = analyzeReducedDensityMatrix(partialTraceQubit2(rho));
  const reduced2 = analyzeReducedDensityMatrix(partialTraceQubit1(rho));

  const xxOp = tensorProduct2x2(createGateMatrix('X'), createGateMatrix('X'));
  const yyOp = tensorProduct2x2(createGateMatrix('Y'), createGateMatrix('Y'));
  const zzOp = tensorProduct2x2(createGateMatrix('Z'), createGateMatrix('Z'));

  const pauliCorrelations: BellCorrelations = {
    xx: matrix4x4Trace(matrix4x4Multiply(rho, xxOp)).re,
    yy: matrix4x4Trace(matrix4x4Multiply(rho, yyOp)).re,
    zz: matrix4x4Trace(matrix4x4Multiply(rho, zzOp)).re,
  };

  return {
    trace: tr.re,
    traceImag: tr.im,
    hermiticityError,
    eigenvalues,
    isPositiveSemidefinite,
    purity,
    isPure,
    vonNeumannEntropyBits,
    jointProbabilities,
    reduced1,
    reduced2,
    pauliCorrelations,
  };
}

export function evolveDensityMatrixUnitary(
  rho: Matrix4x4,
  op: TwoQubitGateOp,
): Matrix4x4 {
  validateDensityMatrix(rho, 1e-7);
  const U = createTwoQubitGateMatrix(op);
  const Udag = matrix4x4Adjoint(U);
  return matrix4x4Multiply(matrix4x4Multiply(U, rho), Udag);
}

export function computeFidelity(rho: Matrix4x4, sigma: Matrix4x4): number {
  validateDensityMatrix(rho, 1e-7);
  validateDensityMatrix(sigma, 1e-7);
  const sqrtRho = computeMatrixSqrt4x4(rho);
  const inner = matrix4x4Multiply(matrix4x4Multiply(sqrtRho, sigma), sqrtRho);
  const { eigenvalues } = hermitianEigenDecomposition4x4(inner);
  const trSqrt = eigenvalues.reduce(
    (acc, lam) => acc + Math.sqrt(Math.max(0, lam)),
    0,
  );
  return Math.min(1, Math.max(0, trSqrt * trSqrt));
}

export function computeTraceDistance(rho: Matrix4x4, sigma: Matrix4x4): number {
  validateDensityMatrix(rho, 1e-7);
  validateDensityMatrix(sigma, 1e-7);
  const diff = matrix4x4Sub(rho, sigma);
  const { eigenvalues } = hermitianEigenDecomposition4x4(diff);
  const sumAbs = eigenvalues.reduce((acc, lam) => acc + Math.abs(lam), 0);
  return 0.5 * sumAbs;
}

export function createMixedBellWhiteNoise(
  bellId: BellStateId,
  p: number,
): Matrix4x4 {
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new Error(`Noise parameter p must be in [0, 1] (got ${p}).`);
  }
  const bellRho = createDensityMatrixFromPureState(createBellState(bellId));
  const mixed = createMaximallyMixed4x4();
  return matrix4x4Add(
    matrix4x4Scale(bellRho, 1 - p),
    matrix4x4Scale(mixed, p),
  );
}

export function createSeparableMixedState(
  weights: ReadonlyArray<number>,
  states: ReadonlyArray<TwoQubitState>,
): Matrix4x4 {
  if (weights.length === 0 || weights.length !== states.length) {
    throw new Error('Weights and states arrays must have equal non-zero length.');
  }
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (Math.abs(sumW - 1) > 1e-8) {
    throw new Error(`Mixture weights must sum to 1 (got ${sumW}).`);
  }
  let acc: Matrix4x4 = [
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
  ];
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] < 0) {
      throw new Error('Mixture weights must be non-negative.');
    }
    const term = matrix4x4Scale(
      createDensityMatrixFromPureState(states[i]),
      weights[i],
    );
    acc = matrix4x4Add(acc, term);
  }
  return acc;
}

/* ---------- Wootters Mixed-State Concurrence ---------- */

/**
 * Wootters mixed-state concurrence C(ρ) = max(0, √λ₁ − √λ₂ − √λ₃ − √λ₄),
 * where λ_i are the eigenvalues of ρ ρ̃ in descending order and
 * ρ̃ = (σ_y ⊗ σ_y) ρ* (σ_y ⊗ σ_y).
 *
 * Numerically, instead of calling a non-Hermitian eigensolver on ρ ρ̃,
 * we form the Hermitian positive-semidefinite matrix M = √ρ · ρ̃ · √ρ,
 * which shares the exact eigenvalues λ_i ≥ 0 of ρ ρ̃.
 */
export function computeMixedStateConcurrence(rho: Matrix4x4): number {
  validateDensityMatrix(rho, 1e-7);
  const rhoConj = matrix4x4Conjugate(rho);
  const rhoTilde = matrix4x4Multiply(
    matrix4x4Multiply(SIGMA_Y_TENSOR_Y, rhoConj),
    SIGMA_Y_TENSOR_Y,
  );
  const sqrtRho = computeMatrixSqrt4x4(rho);
  const M = matrix4x4Multiply(matrix4x4Multiply(sqrtRho, rhoTilde), sqrtRho);
  const { eigenvalues } = hermitianEigenDecomposition4x4(M);
  const roots = eigenvalues.map((lam) => Math.sqrt(Math.max(0, lam)));
  const c = roots[0] - roots[1] - roots[2] - roots[3];
  return Math.min(1, Math.max(0, c));
}

/* ---------- Kraus Quantum Noise Channels ---------- */

const ID_2X2: GateMatrix2x2 = createGateMatrix('I');
const X_2X2: GateMatrix2x2 = createGateMatrix('X');
const Z_2X2: GateMatrix2x2 = createGateMatrix('Z');

function scale2x2(M: Matrix2x2, s: number): GateMatrix2x2 {
  return [
    [complex(M[0][0].re * s, M[0][0].im * s), complex(M[0][1].re * s, M[0][1].im * s)],
    [complex(M[1][0].re * s, M[1][0].im * s), complex(M[1][1].re * s, M[1][1].im * s)],
  ];
}

export function createSingleQubitKrausOperators(
  type: NoiseChannelType,
  prob: number,
): GateMatrix2x2[] {
  if (!Number.isFinite(prob) || prob < 0 || prob > 1) {
    throw new Error(`Noise parameter must be in [0, 1] (got ${prob}).`);
  }
  switch (type) {
    case 'bit-flip':
      return [scale2x2(ID_2X2, Math.sqrt(1 - prob)), scale2x2(X_2X2, Math.sqrt(prob))];
    case 'phase-flip':
      return [scale2x2(ID_2X2, Math.sqrt(1 - prob)), scale2x2(Z_2X2, Math.sqrt(prob))];
    case 'depolarizing': {
      const s0 = Math.sqrt(1 - prob);
      const sp = Math.sqrt(prob / 3);
      return [
        scale2x2(ID_2X2, s0),
        scale2x2(X_2X2, sp),
        scale2x2(SIGMA_Y_2X2, sp),
        scale2x2(Z_2X2, sp),
      ];
    }
    case 'amplitude-damping': {
      const s1 = Math.sqrt(1 - prob);
      const sg = Math.sqrt(prob);
      return [
        [
          [ONE, ZERO],
          [ZERO, complex(s1, 0)],
        ],
        [
          [ZERO, complex(sg, 0)],
          [ZERO, ZERO],
        ],
      ];
    }
  }
}

export function liftKrausOperatorsToTwoQubit(
  kraus2x2: ReadonlyArray<GateMatrix2x2>,
  target: 1 | 2,
): Matrix4x4[] {
  if (target !== 1 && target !== 2) {
    throw new Error(`Invalid target qubit ${String(target)}; expected 1 or 2.`);
  }
  return kraus2x2.map((K) =>
    target === 1 ? tensorProduct2x2(K, ID_2X2) : tensorProduct2x2(ID_2X2, K),
  );
}

export function computeKrausCompletenessError4x4(
  krausOps: ReadonlyArray<Matrix4x4>,
): number {
  let sum: Matrix4x4 = [
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
  ];
  for (const K of krausOps) {
    sum = matrix4x4Add(sum, matrix4x4Multiply(matrix4x4Adjoint(K), K));
  }
  const diff = matrix4x4Sub(sum, createIdentity4x4());
  let frob2 = 0;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      frob2 += cAbs2(diff[i][j]);
    }
  }
  return Math.sqrt(frob2);
}

export function applyKrausChannel(
  rho: Matrix4x4,
  krausOps: ReadonlyArray<Matrix4x4>,
  tolerance: number = 1e-8,
): { rho: Matrix4x4; completenessError: number } {
  validateDensityMatrix(rho, 1e-7);
  if (krausOps.length === 0) {
    throw new Error('Kraus operator list cannot be empty.');
  }
  const completenessError = computeKrausCompletenessError4x4(krausOps);
  if (completenessError > tolerance) {
    throw new Error(
      `Kraus operators are not trace-preserving: ||Σ K†K − I||_F = ${completenessError.toExponential(3)}.`,
    );
  }
  let out: Matrix4x4 = [
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
    [ZERO, ZERO, ZERO, ZERO],
  ];
  for (const K of krausOps) {
    const term = matrix4x4Multiply(
      matrix4x4Multiply(K, rho),
      matrix4x4Adjoint(K),
    );
    out = matrix4x4Add(out, term);
  }
  return { rho: out, completenessError };
}

export function applySingleQubitNoiseChannel(
  rho: Matrix4x4,
  type: NoiseChannelType,
  prob: number,
  target: 1 | 2,
): { rho: Matrix4x4; completenessError: number } {
  const k2 = createSingleQubitKrausOperators(type, prob);
  const k4 = liftKrausOperatorsToTwoQubit(k2, target);
  return applyKrausChannel(rho, k4);
}
