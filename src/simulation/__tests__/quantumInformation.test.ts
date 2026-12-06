import { describe, expect, it } from 'vitest';
import {
  applyGateToState,
  areStatesEquivalentUpToGlobalPhase,
  cAbs2,
  cAdd,
  cConj,
  cExpI,
  cMul,
  collapseStateToBasis,
  complex,
  computeMeasurementProbabilities,
  computeUnitarityError,
  createBasisPresetState,
  createGateMatrix,
  createQubitFromAngles,
  evaluateCircuit,
  innerProduct,
  normalizeQubitState,
  sampleMeasurements,
  stateToBlochVector,
  validateQubitState,
  type GateId,
} from '../calculations/quantumInformation';

describe('Quantum Information Laboratory — Single-Qubit Engine', () => {
  describe('A. Complex arithmetic & state representation', () => {
    it('normalizes arbitrary non-zero complex amplitudes to unit norm', () => {
      const state = normalizeQubitState(complex(3, 4), complex(0, 5));
      const norm2 = cAbs2(state.alpha) + cAbs2(state.beta);
      expect(norm2).toBeCloseTo(1, 10);
      expect(() => validateQubitState(state)).not.toThrow();
    });

    it('creates states from Bloch angles (theta, phi, globalPhase) with unit norm', () => {
      const state = createQubitFromAngles(Math.PI / 3, (2 * Math.PI) / 3, 0.75);
      expect(() => validateQubitState(state)).not.toThrow();
      const norm2 = cAbs2(state.alpha) + cAbs2(state.beta);
      expect(norm2).toBeCloseTo(1, 10);
    });

    it('detects global-phase equivalence while rejecting distinct relative phases', () => {
      const plus = createBasisPresetState('+');
      const minus = createBasisPresetState('-');
      const phaseFactor = cExpI(1.234);
      const plusWithGlobalPhase = normalizeQubitState(
        cMul(phaseFactor, plus.alpha),
        cMul(phaseFactor, plus.beta),
      );

      expect(areStatesEquivalentUpToGlobalPhase(plus, plusWithGlobalPhase)).toBe(true);
      expect(areStatesEquivalentUpToGlobalPhase(plus, minus)).toBe(false);
    });

    it('computes inner products satisfying <0|1> = 0 and <+|+> = 1', () => {
      const zero = createBasisPresetState('0');
      const one = createBasisPresetState('1');
      const plus = createBasisPresetState('+');

      const overlap01 = innerProduct(zero, one);
      expect(overlap01.re).toBeCloseTo(0, 10);
      expect(overlap01.im).toBeCloseTo(0, 10);

      const overlapPP = innerProduct(plus, plus);
      expect(overlapPP.re).toBeCloseTo(1, 10);
      expect(overlapPP.im).toBeCloseTo(0, 10);

      const sum = cAdd(cConj(complex(1, 2)), complex(1, 2));
      expect(sum.re).toBeCloseTo(2, 10);
      expect(sum.im).toBeCloseTo(0, 10);
    });
  });

  describe('B. Bloch sphere coordinate mapping', () => {
    it('maps all 6 cardinal basis states to exact unit-length Bloch vectors', () => {
      const expected: Array<[Parameters<typeof createBasisPresetState>[0], [number, number, number]]> = [
        ['0', [0, 0, 1]],
        ['1', [0, 0, -1]],
        ['+', [1, 0, 0]],
        ['-', [-1, 0, 0]],
        ['+i', [0, 1, 0]],
        ['-i', [0, -1, 0]],
      ];

      for (const [preset, [ex, ey, ez]] of expected) {
        const bloch = stateToBlochVector(createBasisPresetState(preset));
        expect(bloch.rx).toBeCloseTo(ex, 8);
        expect(bloch.ry).toBeCloseTo(ey, 8);
        expect(bloch.rz).toBeCloseTo(ez, 8);
        expect(bloch.magnitude).toBeCloseTo(1, 8);
      }
    });
  });

  describe('C. Quantum gates, unitarity, and operator algebra', () => {
    it('verifies every supported gate is unitary (||U†U - I||_F < 1e-10)', () => {
      const gates: GateId[] = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T', 'RX', 'RY', 'RZ'];
      for (const gateId of gates) {
        const matrix = createGateMatrix(gateId, Math.PI / 3);
        expect(computeUnitarityError(matrix)).toBeLessThan(1e-10);
      }
    });

    it('satisfies X|0> = |1>, H|0> = |+>, H^2 = I, and Z|+> = |->', () => {
      const zero = createBasisPresetState('0');
      const one = createBasisPresetState('1');
      const plus = createBasisPresetState('+');
      const minus = createBasisPresetState('-');

      const x0 = applyGateToState(zero, 'X').state;
      expect(areStatesEquivalentUpToGlobalPhase(x0, one)).toBe(true);

      const h0 = applyGateToState(zero, 'H').state;
      expect(areStatesEquivalentUpToGlobalPhase(h0, plus)).toBe(true);

      const hh0 = applyGateToState(h0, 'H').state;
      expect(areStatesEquivalentUpToGlobalPhase(hh0, zero)).toBe(true);

      const zPlus = applyGateToState(plus, 'Z').state;
      expect(areStatesEquivalentUpToGlobalPhase(zPlus, minus)).toBe(true);
    });

    it('satisfies Pauli algebra X^2 = Y^2 = Z^2 = I and S^2 = Z, T^2 = S', () => {
      const arbitrary = createQubitFromAngles(Math.PI / 4, Math.PI / 5);

      for (const pauli of ['X', 'Y', 'Z'] as const) {
        const once = applyGateToState(arbitrary, pauli).state;
        const twice = applyGateToState(once, pauli).state;
        expect(areStatesEquivalentUpToGlobalPhase(twice, arbitrary)).toBe(true);
      }

      const s1 = applyGateToState(arbitrary, 'S').state;
      const s2 = applyGateToState(s1, 'S').state;
      const z1 = applyGateToState(arbitrary, 'Z').state;
      expect(areStatesEquivalentUpToGlobalPhase(s2, z1)).toBe(true);

      const t1 = applyGateToState(arbitrary, 'T').state;
      const t2 = applyGateToState(t1, 'T').state;
      expect(areStatesEquivalentUpToGlobalPhase(t2, s1)).toBe(true);
    });

    it('satisfies 2pi rotation global-phase equivalence and pi-rotation axes', () => {
      const zero = createBasisPresetState('0');
      const one = createBasisPresetState('1');
      const plusI = createBasisPresetState('+i');
      const minusI = createBasisPresetState('-i');

      const rxPi = applyGateToState(zero, 'RX', Math.PI).state;
      expect(areStatesEquivalentUpToGlobalPhase(rxPi, one)).toBe(true);

      const ryPi = applyGateToState(zero, 'RY', Math.PI).state;
      expect(areStatesEquivalentUpToGlobalPhase(ryPi, one)).toBe(true);

      const rxHalfPi = applyGateToState(zero, 'RX', Math.PI / 2).state;
      expect(areStatesEquivalentUpToGlobalPhase(rxHalfPi, minusI)).toBe(true);

      const rzPi = applyGateToState(plusI, 'RZ', Math.PI).state;
      expect(areStatesEquivalentUpToGlobalPhase(rzPi, minusI)).toBe(true);

      const rx2Pi = applyGateToState(zero, 'RX', 2 * Math.PI).state;
      expect(areStatesEquivalentUpToGlobalPhase(rx2Pi, zero)).toBe(true);
    });
  });

  describe('D. Relative phase interference', () => {
    it('distinguishes |+> and |-> after Hadamard interference', () => {
      const plus = createBasisPresetState('+');
      const minus = createBasisPresetState('-');

      const hPlus = applyGateToState(plus, 'H').state;
      const hMinus = applyGateToState(minus, 'H').state;

      expect(computeMeasurementProbabilities(hPlus).p0).toBeCloseTo(1, 10);
      expect(computeMeasurementProbabilities(hMinus).p1).toBeCloseTo(1, 10);
    });
  });

  describe('E. Born-rule measurement & seeded sampling', () => {
    it('ensures P(0) + P(1) = 1 and collapses to exact basis states', () => {
      const state = createQubitFromAngles(Math.PI / 3, Math.PI / 4);
      const probs = computeMeasurementProbabilities(state);
      expect(probs.p0 + probs.p1).toBeCloseTo(1, 10);
      expect(probs.p0).toBeCloseTo(0.75, 10);
      expect(probs.p1).toBeCloseTo(0.25, 10);

      expect(areStatesEquivalentUpToGlobalPhase(collapseStateToBasis(0), createBasisPresetState('0'))).toBe(true);
      expect(areStatesEquivalentUpToGlobalPhase(collapseStateToBasis(1), createBasisPresetState('1'))).toBe(true);
    });

    it('produces reproducible seeded shots and converges within statistical tolerance over 10,000 shots', () => {
      const state = createQubitFromAngles(Math.PI / 3, 0);
      const runA = sampleMeasurements(state, 10000, 42);
      const runB = sampleMeasurements(state, 10000, 42);

      expect(runA.counts0).toBe(runB.counts0);
      expect(runA.counts1).toBe(runB.counts1);
      expect(runA.counts0 + runA.counts1).toBe(10000);
      expect(runA.diff0).toBeLessThan(0.02);
      expect(runA.diff1).toBeLessThan(0.02);
    });
  });

  describe('F. Ordered quantum circuit evaluation', () => {
    it('is order-sensitive (H -> Z != Z -> H on |0>)', () => {
      const zero = createBasisPresetState('0');
      const hz = evaluateCircuit(zero, [
        { id: '1', type: 'gate', gateId: 'H' },
        { id: '2', type: 'gate', gateId: 'Z' },
      ]);
      const zh = evaluateCircuit(zero, [
        { id: '1', type: 'gate', gateId: 'Z' },
        { id: '2', type: 'gate', gateId: 'H' },
      ]);

      expect(areStatesEquivalentUpToGlobalPhase(hz.finalState, zh.finalState)).toBe(false);
      expect(hz.trace).toHaveLength(2);
    });

    it('supports mid-circuit measurement collapse when collapseOnMeasure is enabled', () => {
      const zero = createBasisPresetState('0');
      const res = evaluateCircuit(
        zero,
        [
          { id: '1', type: 'gate', gateId: 'H' },
          { id: '2', type: 'measure' },
        ],
        { collapseOnMeasure: true, seed: 7 },
      );
      expect(res.trace[1].measuredOutcome === 0 || res.trace[1].measuredOutcome === 1).toBe(true);
      expect(
        res.finalProbabilities.p0 === 1 || res.finalProbabilities.p1 === 1,
      ).toBe(true);
    });
  });

  describe('G. Invalid input handling', () => {
    it('rejects zero-norm state normalization and NaN/non-unitary states', () => {
      expect(() => normalizeQubitState(complex(0, 0), complex(0, 0))).toThrow();
      expect(() => validateQubitState({ alpha: complex(Number.NaN, 0), beta: complex(1, 0) })).toThrow();
      expect(() => validateQubitState({ alpha: complex(1, 0), beta: complex(1, 0) })).toThrow();
      expect(() => sampleMeasurements(createBasisPresetState('0'), 0)).toThrow();
    });
  });
});
