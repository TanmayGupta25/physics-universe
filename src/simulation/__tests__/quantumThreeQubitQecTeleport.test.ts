import { describe, expect, it } from 'vitest';
import {
  runRepetitionQecProtocol,
  selectRepetitionRecovery,
} from '../calculations/quantumErrorCorrection';
import {
  complex,
  createBasisPresetState,
  createQubitFromAngles,
} from '../calculations/quantumInformation';
import {
  runTeleportationProtocol,
  type TeleportationOutcomeBits,
} from '../calculations/quantumTeleportation';
import {
  analyzeThreeQubitReducedStates,
  applyCnot3,
  applySingleQubitGate3,
  applySwap3,
  applyToffoli3,
  areThreeQubitStatesEquivalentUpToGlobalPhase,
  computeSingleQubitMarginal,
  computeThreeQubitPauliExpectation,
  computeThreeQubitProbabilities,
  createBasisThreeQubitState,
  createGhzState,
  createPlusThreeQubitState,
  createProductThreeQubitState,
  createWState,
  evaluateThreeQubitCircuit,
  measureThreeQubitSubsystem,
  normalizeThreeQubitState,
  THREE_QUBIT_BASIS_IDS,
  threeQubitNormSquared,
  validateThreeQubitState,
} from '../calculations/quantumThreeQubit';

describe('Milestone 7 — Three-Qubit Lab, Quantum Error Correction & Teleportation', () => {
  describe('8.1 Three-qubit state validation & basis ordering', () => {
    it('constructs all 8 basis states in exact MSB-to-LSB order with unit norm', () => {
      THREE_QUBIT_BASIS_IDS.forEach((basis, idx) => {
        const s = createBasisThreeQubitState(basis);
        expect(threeQubitNormSquared(s)).toBeCloseTo(1, 10);
        const probs = computeThreeQubitProbabilities(s);
        expect(probs[idx]).toBeCloseTo(1, 10);
      });

      const oneZeroZero = createProductThreeQubitState(
        createBasisPresetState('1'),
        createBasisPresetState('0'),
        createBasisPresetState('0'),
      );
      expect(
        areThreeQubitStatesEquivalentUpToGlobalPhase(
          oneZeroZero,
          createBasisThreeQubitState('100'),
        ),
      ).toBe(true);
    });

    it('rejects wrong dimensions, zero-norm, NaN, and infinite amplitudes', () => {
      const z = complex(0, 0);
      expect(() => validateThreeQubitState([z, z])).toThrow();
      expect(() => normalizeThreeQubitState([z, z, z, z, z, z, z, z])).toThrow();
      expect(() =>
        validateThreeQubitState([
          { re: Number.NaN, im: 0 },
          z,
          z,
          z,
          z,
          z,
          z,
          z,
        ]),
      ).toThrow();
      expect(() =>
        validateThreeQubitState([
          { re: Number.POSITIVE_INFINITY, im: 0 },
          z,
          z,
          z,
          z,
          z,
          z,
          z,
        ]),
      ).toThrow();
    });
  });

  describe('8.2 Three-qubit gates & Toffoli on all 8 basis inputs', () => {
    it('verifies Toffoli flips target iff both controls are 1 across all 8 basis states', () => {
      for (const basis of THREE_QUBIT_BASIS_IDS) {
        const s = createBasisThreeQubitState(basis);
        const out = applyToffoli3(s, 1, 2, 3);
        const expectedBasis =
          basis[0] === '1' && basis[1] === '1'
            ? (`11${basis[2] === '0' ? '1' : '0'}` as const)
            : basis;
        expect(
          areThreeQubitStatesEquivalentUpToGlobalPhase(
            out,
            createBasisThreeQubitState(expectedBasis),
          ),
        ).toBe(true);
        // Self-inverse
        expect(
          areThreeQubitStatesEquivalentUpToGlobalPhase(
            applyToffoli3(out, 1, 2, 3),
            s,
          ),
        ).toBe(true);
      }
    });

    it('verifies H, CNOT, SWAP, and inverse identities preserve normalization', () => {
      const s = createPlusThreeQubitState();
      expect(threeQubitNormSquared(s)).toBeCloseTo(1, 10);

      const h1 = applySingleQubitGate3(createBasisThreeQubitState('000'), 1, 'H');
      const h1Twice = applySingleQubitGate3(h1, 1, 'H');
      expect(
        areThreeQubitStatesEquivalentUpToGlobalPhase(
          h1Twice,
          createBasisThreeQubitState('000'),
        ),
      ).toBe(true);

      const s100 = createBasisThreeQubitState('100');
      const swapped = applySwap3(s100, 1, 3);
      expect(
        areThreeQubitStatesEquivalentUpToGlobalPhase(
          swapped,
          createBasisThreeQubitState('001'),
        ),
      ).toBe(true);

      const cnot31 = applyCnot3(createBasisThreeQubitState('001'), 3, 1);
      expect(
        areThreeQubitStatesEquivalentUpToGlobalPhase(
          cnot31,
          createBasisThreeQubitState('101'),
        ),
      ).toBe(true);
    });
  });

  describe('8.3, 8.4 & 8.5 GHZ, W states, marginal probabilities & seeded measurement', () => {
    it('verifies GHZ circuit construction, probabilities, reduced states, and XXX correlation', () => {
      const circ = evaluateThreeQubitCircuit(createBasisThreeQubitState('000'), [
        { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
        { id: '2', type: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
        { id: '3', type: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
      ]);
      const ghz = createGhzState();
      expect(
        areThreeQubitStatesEquivalentUpToGlobalPhase(circ.finalState, ghz),
      ).toBe(true);

      const probs = computeThreeQubitProbabilities(ghz);
      expect(probs[0]).toBeCloseTo(0.5, 8);
      expect(probs[7]).toBeCloseTo(0.5, 8);
      for (let i = 1; i < 7; i++) expect(probs[i]).toBeCloseTo(0, 10);

      const red = analyzeThreeQubitReducedStates(ghz);
      expect(red.q1.purity).toBeCloseTo(0.5, 8);
      expect(red.q2.purity).toBeCloseTo(0.5, 8);
      expect(red.q3.purity).toBeCloseTo(0.5, 8);
      expect(computeThreeQubitPauliExpectation(ghz, 'X', 'X', 'X')).toBeCloseTo(
        1,
        8,
      );

      // Seeded measurement collapse of q1 on GHZ collapses to |000> or |111>
      const m1 = measureThreeQubitSubsystem(ghz, [1], 42);
      const m2 = measureThreeQubitSubsystem(ghz, [1], 42);
      expect(m1.outcomeBits).toBe(m2.outcomeBits);
      expect(m1.outcomeProbability).toBeCloseTo(0.5, 8);
      expect(() => measureThreeQubitSubsystem(ghz, [])).toThrow();
    });

    it('verifies W state probabilities (1/3 each on 001, 010, 100) and reduced states', () => {
      const w = createWState();
      expect(threeQubitNormSquared(w)).toBeCloseTo(1, 10);
      const probs = computeThreeQubitProbabilities(w);
      expect(probs[1]).toBeCloseTo(1 / 3, 8);
      expect(probs[2]).toBeCloseTo(1 / 3, 8);
      expect(probs[4]).toBeCloseTo(1 / 3, 8);

      const mQ1 = computeSingleQubitMarginal(w, 1);
      expect(mQ1.p0).toBeCloseTo(2 / 3, 8);
      expect(mQ1.p1).toBeCloseTo(1 / 3, 8);

      const red = analyzeThreeQubitReducedStates(w);
      expect(red.q1.purity).toBeCloseTo(5 / 9, 8);
    });
  });

  describe('8.6 Quantum Error Correction (3-qubit repetition code)', () => {
    it('recovers logical states from none, X1, X2, X3 with fidelity 1 and verifies syndrome table', () => {
      expect(selectRepetitionRecovery(1, 1)).toBe('none');
      expect(selectRepetitionRecovery(-1, 1)).toBe('X1');
      expect(selectRepetitionRecovery(-1, -1)).toBe('X2');
      expect(selectRepetitionRecovery(1, -1)).toBe('X3');

      const logicalStates = [
        createBasisPresetState('0'),
        createBasisPresetState('1'),
        createBasisPresetState('+'),
        createQubitFromAngles(Math.PI / 3, (2 * Math.PI) / 5),
      ];

      for (const logical of logicalStates) {
        for (const err of ['none', 'X1', 'X2', 'X3'] as const) {
          const res = runRepetitionQecProtocol(logical, err);
          expect(res.fidelityWithEncoded).toBeCloseTo(1, 8);
          expect(res.isRecoveredUpToGlobalPhase).toBe(true);
        }
      }
    });

    it('exposes the phase-flip limitation: Z1 error yields (+1, +1) syndrome and 0 fidelity on |+_L>', () => {
      const plus = createBasisPresetState('+');
      const res = runRepetitionQecProtocol(plus, 'Z1');
      expect(res.syndrome.s1).toBe(1);
      expect(res.syndrome.s2).toBe(1);
      expect(res.syndrome.recommendedRecovery).toBe('none');
      expect(res.fidelityWithEncoded).toBeCloseTo(0, 8);
    });
  });

  describe('8.7 Quantum Teleportation across all 6 inputs and all 4 Bell branches', () => {
    it('teleports |0>, |1>, |+>, |->, |+i>, and general superposition with F = 1 across every branch', () => {
      const inputs = [
        createBasisPresetState('0'),
        createBasisPresetState('1'),
        createBasisPresetState('+'),
        createBasisPresetState('-'),
        createBasisPresetState('+i'),
        createQubitFromAngles(Math.PI / 3, 1.15),
      ];
      const branches: TeleportationOutcomeBits[] = ['00', '01', '10', '11'];

      for (const input of inputs) {
        for (const branch of branches) {
          const res = runTeleportationProtocol(input, { forcedBranch: branch });
          expect(res.bellMeasurementMarginal.p00).toBeCloseTo(0.25, 8);
          expect(res.bellMeasurementMarginal.p01).toBeCloseTo(0.25, 8);
          expect(res.bellMeasurementMarginal.p10).toBeCloseTo(0.25, 8);
          expect(res.bellMeasurementMarginal.p11).toBeCloseTo(0.25, 8);
          expect(res.measuredBits).toBe(branch);
          expect(res.receiverAnalysis.purity).toBeCloseTo(1, 7);
          expect(res.fidelityWithInput).toBeCloseTo(1, 7);
        }

        // Seeded stochastic runs across multiple seeds
        for (const seed of [1, 42, 999]) {
          const res = runTeleportationProtocol(input, { seed });
          expect(res.fidelityWithInput).toBeCloseTo(1, 7);
        }
      }
    });
  });
});
