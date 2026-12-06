import {
  matrix4x4Adjoint,
  matrix4x4Multiply,
  matrix4x4Trace,
  validateDensityMatrix,
} from './quantumDensityMatrix';
import { tensorProduct2x2, type Matrix4x4 } from './quantumEntanglement';
import {
  complex,
  createGateMatrix,
  type GateMatrix2x2,
} from './quantumInformation';

/**
 * CHSH Bell-Inequality Calculation Engine.
 *
 * Observable convention in the x-z plane:
 *   A(θ) = cos(θ) Z + sin(θ) X
 *
 * Correlation:
 *   E(θ_A, θ_B) = Tr[ρ (A(θ_A) ⊗ A(θ_B))]
 *
 * CHSH parameter:
 *   S = E(a, b) + E(a, b') + E(a', b) − E(a', b')
 *   Classical local hidden-variable bound: |S| ≤ 2
 *   Quantum Tsirelson bound: |S| ≤ 2√2 ≈ 2.828427
 */

export interface ChshAnglesDeg {
  a: number;
  aPrime: number;
  b: number;
  bPrime: number;
}

export const DEFAULT_CHSH_ANGLES_DEG: ChshAnglesDeg = {
  a: 0,
  aPrime: 90,
  b: 45,
  bPrime: -45,
};

export type ChshClassification =
  | 'classical-bound'
  | 'bell-violation'
  | 'quantum-maximum';

export interface ChshEvaluationResult {
  anglesDeg: ChshAnglesDeg;
  eAB: number;
  eABPrime: number;
  eAPrimeB: number;
  eAPrimeBPrime: number;
  sValue: number;
  absS: number;
  classicalBound: number;
  quantumBound: number;
  classification: ChshClassification;
  violatesClassical: boolean;
}

export interface ChshSettingSample {
  theoreticalE: number;
  empiricalE: number;
  shots: number;
  countsSame: number;
  countsOpposite: number;
  pPlusPlus: number;
  pPlusMinus: number;
  pMinusPlus: number;
  pMinusMinus: number;
}

export interface ChshFiniteShotResult {
  shotsPerSetting: number;
  ab: ChshSettingSample;
  abPrime: ChshSettingSample;
  aPrimeB: ChshSettingSample;
  aPrimeBPrime: ChshSettingSample;
  empiricalS: number;
  absEmpiricalS: number;
  empiricalViolatesClassical: boolean;
}

const CLASSICAL_BOUND = 2;
const QUANTUM_BOUND = 2 * Math.SQRT2;

export function chshObservable2x2(thetaRad: number): GateMatrix2x2 {
  if (!Number.isFinite(thetaRad)) {
    throw new Error(`Measurement angle must be finite (got ${thetaRad}).`);
  }
  const c = Math.cos(thetaRad);
  const s = Math.sin(thetaRad);
  // A(θ) = cos(θ) Z + sin(θ) X = [[cos θ, sin θ], [sin θ, -cos θ]]
  return [
    [complex(c, 0), complex(s, 0)],
    [complex(s, 0), complex(-c, 0)],
  ];
}

export function computeChshCorrelation(
  rho: Matrix4x4,
  thetaARad: number,
  thetaBRad: number,
): number {
  validateDensityMatrix(rho, 1e-7);
  const opA = chshObservable2x2(thetaARad);
  const opB = chshObservable2x2(thetaBRad);
  const jointOp = tensorProduct2x2(opA, opB);
  const tr = matrix4x4Trace(matrix4x4Multiply(rho, jointOp));
  if (Math.abs(tr.im) > 1e-6) {
    throw new Error(
      `CHSH expectation value has non-negligible imaginary component (${tr.im.toExponential(3)}).`,
    );
  }
  if (tr.re < -1 - 1e-6 || tr.re > 1 + 1e-6) {
    throw new Error(
      `CHSH correlation out of physical range [-1, 1] (got ${tr.re}).`,
    );
  }
  return Math.max(-1, Math.min(1, tr.re));
}

export function evaluateChshExperiment(
  rho: Matrix4x4,
  anglesDeg: ChshAnglesDeg = DEFAULT_CHSH_ANGLES_DEG,
): ChshEvaluationResult {
  validateDensityMatrix(rho, 1e-7);
  const deg2rad = Math.PI / 180;
  const eAB = computeChshCorrelation(
    rho,
    anglesDeg.a * deg2rad,
    anglesDeg.b * deg2rad,
  );
  const eABPrime = computeChshCorrelation(
    rho,
    anglesDeg.a * deg2rad,
    anglesDeg.bPrime * deg2rad,
  );
  const eAPrimeB = computeChshCorrelation(
    rho,
    anglesDeg.aPrime * deg2rad,
    anglesDeg.b * deg2rad,
  );
  const eAPrimeBPrime = computeChshCorrelation(
    rho,
    anglesDeg.aPrime * deg2rad,
    anglesDeg.bPrime * deg2rad,
  );

  const sValue = eAB + eABPrime + eAPrimeB - eAPrimeBPrime;
  const absS = Math.abs(sValue);

  let classification: ChshClassification = 'classical-bound';
  if (Math.abs(absS - QUANTUM_BOUND) <= 1e-4) {
    classification = 'quantum-maximum';
  } else if (absS > CLASSICAL_BOUND + 1e-6) {
    classification = 'bell-violation';
  }

  return {
    anglesDeg: { ...anglesDeg },
    eAB,
    eABPrime,
    eAPrimeB,
    eAPrimeBPrime,
    sValue,
    absS,
    classicalBound: CLASSICAL_BOUND,
    quantumBound: QUANTUM_BOUND,
    classification,
    violatesClassical: absS > CLASSICAL_BOUND + 1e-6,
  };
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

function sampleSingleChshSetting(
  rho: Matrix4x4,
  thetaARad: number,
  thetaBRad: number,
  shots: number,
  rng: () => number,
): ChshSettingSample {
  const theoreticalE = computeChshCorrelation(rho, thetaARad, thetaBRad);

  // Rotate measurement basis A(θ) -> Z via U = R_y(-θ_A) ⊗ R_y(-θ_B)
  const ryA = createGateMatrix('RY', -thetaARad);
  const ryB = createGateMatrix('RY', -thetaBRad);
  const U = tensorProduct2x2(ryA, ryB);
  const rotated = matrix4x4Multiply(
    matrix4x4Multiply(U, rho),
    matrix4x4Adjoint(U),
  );

  const pPlusPlus = Math.max(0, rotated[0][0].re);
  const pPlusMinus = Math.max(0, rotated[1][1].re);
  const pMinusPlus = Math.max(0, rotated[2][2].re);
  const pMinusMinus = Math.max(0, rotated[3][3].re);
  const total = pPlusPlus + pPlusMinus + pMinusPlus + pMinusMinus || 1;

  const c0 = pPlusPlus / total;
  const c1 = c0 + pPlusMinus / total;
  const c2 = c1 + pMinusPlus / total;

  let countsSame = 0;
  let countsOpposite = 0;
  for (let i = 0; i < shots; i++) {
    const r = rng();
    if (r < c0 || r >= c2) {
      countsSame += 1;
    } else {
      countsOpposite += 1;
    }
  }

  const empiricalE = (countsSame - countsOpposite) / shots;

  return {
    theoreticalE,
    empiricalE,
    shots,
    countsSame,
    countsOpposite,
    pPlusPlus: pPlusPlus / total,
    pPlusMinus: pPlusMinus / total,
    pMinusPlus: pMinusPlus / total,
    pMinusMinus: pMinusMinus / total,
  };
}

export function sampleChshExperiment(
  rho: Matrix4x4,
  anglesDeg: ChshAnglesDeg,
  shotsPerSetting: number,
  seed?: number,
): ChshFiniteShotResult {
  validateDensityMatrix(rho, 1e-7);
  if (
    !Number.isInteger(shotsPerSetting) ||
    shotsPerSetting <= 0 ||
    shotsPerSetting > 100000
  ) {
    throw new Error(
      `shotsPerSetting must be an integer in [1, 100000] (got ${shotsPerSetting}).`,
    );
  }
  const rng =
    seed !== undefined ? createMulberry32(seed) : () => Math.random();
  const deg2rad = Math.PI / 180;

  const ab = sampleSingleChshSetting(
    rho,
    anglesDeg.a * deg2rad,
    anglesDeg.b * deg2rad,
    shotsPerSetting,
    rng,
  );
  const abPrime = sampleSingleChshSetting(
    rho,
    anglesDeg.a * deg2rad,
    anglesDeg.bPrime * deg2rad,
    shotsPerSetting,
    rng,
  );
  const aPrimeB = sampleSingleChshSetting(
    rho,
    anglesDeg.aPrime * deg2rad,
    anglesDeg.b * deg2rad,
    shotsPerSetting,
    rng,
  );
  const aPrimeBPrime = sampleSingleChshSetting(
    rho,
    anglesDeg.aPrime * deg2rad,
    anglesDeg.bPrime * deg2rad,
    shotsPerSetting,
    rng,
  );

  const empiricalS =
    ab.empiricalE +
    abPrime.empiricalE +
    aPrimeB.empiricalE -
    aPrimeBPrime.empiricalE;
  const absEmpiricalS = Math.abs(empiricalS);

  return {
    shotsPerSetting,
    ab,
    abPrime,
    aPrimeB,
    aPrimeBPrime,
    empiricalS,
    absEmpiricalS,
    empiricalViolatesClassical: absEmpiricalS > CLASSICAL_BOUND + 1e-6,
  };
}
