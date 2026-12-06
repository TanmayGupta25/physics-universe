import { describe, expect, it } from 'vitest';
import {
  computeDirectDft,
  computeGroverTheoreticalSuccess,
  recommendedGroverIterations,
  runBernsteinVaziraniAlgorithm,
  runDeutschAlgorithm,
  runGroverSearch,
  runQftExperiment,
} from '../calculations/quantumAlgorithms';
import { evaluateTwoQubitCircuit } from '../calculations/quantumEntanglement';
import {
  createBasisPresetState,
  evaluateCircuit,
} from '../calculations/quantumInformation';
import {
  applyGateInPlace,
  areStateVectorsEquivalentUpToGlobalPhase,
  computeProbabilities,
  computeStateNormSquared,
  createBasisStateVector,
  createZeroStateVector,
  DEFAULT_RESOURCE_POLICY,
  estimateStateVectorBytes,
  executeQuantumCircuit,
  sampleStateVector,
  validateResourceRequest,
  validateStateVector,
} from '../calculations/quantumSimulator';
import {
  createBasisThreeQubitState,
  evaluateThreeQubitCircuit,
} from '../calculations/quantumThreeQubit';

describe('Milestone 8 — Configurable n-Qubit Simulator & Quantum Algorithms', () => {
  describe('12.1 Core n-qubit state-vector engine & resource safeguards', () => {
    it('enforces resource limits before allocation and rejects invalid inputs', () => {
      expect(estimateStateVectorBytes(16)).toBe(1048576);
      expect(() =>
        validateResourceRequest({ numQubits: 20, policy: DEFAULT_RESOURCE_POLICY }),
      ).toThrow();
      expect(() =>
        validateResourceRequest({ numQubits: 0 }),
      ).toThrow();
      expect(() =>
        validateResourceRequest({ numQubits: 3, circuitDepth: 999 }),
      ).toThrow();
      expect(() =>
        validateResourceRequest({ numQubits: 3, shots: 0 }),
      ).toThrow();
      expect(() => createZeroStateVector(19)).toThrow();
    });

    it('supports empty circuits, preserves norm, and executes in exact order', () => {
      const empty = executeQuantumCircuit({ numQubits: 4, instructions: [] });
      expect(empty.normSquared).toBeCloseTo(1, 10);
      expect(empty.probabilities[0]).toBeCloseTo(1, 10);

      // Order sensitivity: H then Z != Z then H on |0>
      const hz = executeQuantumCircuit({
        numQubits: 1,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'Z' } },
        ],
      });
      const zh = executeQuantumCircuit({
        numQubits: 1,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'Z' } },
          { id: '2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
        ],
      });
      expect(
        areStateVectorsEquivalentUpToGlobalPhase(hz.finalState, zh.finalState),
      ).toBe(false);
    });

    it('validates Toffoli on all 8 basis states and supports seeded sampling', () => {
      for (let idx = 0; idx < 8; idx++) {
        const sv = createBasisStateVector(3, idx);
        applyGateInPlace(sv, { kind: 'toffoli', control1: 1, control2: 2, target: 3 });
        const expected = idx >= 6 ? idx ^ 1 : idx;
        expect(computeProbabilities(sv)[expected]).toBeCloseTo(1, 10);
        validateStateVector(sv);
      }

      const ghz = executeQuantumCircuit({
        numQubits: 3,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
          { id: '3', kind: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
        ],
      }).finalState;
      const s1 = sampleStateVector(ghz, 1000, 77);
      const s2 = sampleStateVector(ghz, 1000, 77);
      expect(s1.counts.get(0)).toBe(s2.counts.get(0));
      expect((s1.counts.get(0) ?? 0) + (s1.counts.get(7) ?? 0)).toBe(1000);
    });
  });

  describe('12.2 Deutsch algorithm', () => {
    it('classifies all 4 Boolean functions accurately with 1 oracle invocation', () => {
      const c0 = runDeutschAlgorithm('constant-0');
      expect(c0.classification).toBe('constant');
      expect(c0.pQubit1Zero).toBeCloseTo(1, 8);
      expect(c0.execution.normSquared).toBeCloseTo(1, 8);

      const c1 = runDeutschAlgorithm('constant-1');
      expect(c1.classification).toBe('constant');
      expect(c1.pQubit1Zero).toBeCloseTo(1, 8);

      const bId = runDeutschAlgorithm('balanced-id');
      expect(bId.classification).toBe('balanced');
      expect(bId.pQubit1One).toBeCloseTo(1, 8);

      const bNot = runDeutschAlgorithm('balanced-not');
      expect(bNot.classification).toBe('balanced');
      expect(bNot.pQubit1One).toBeCloseTo(1, 8);
    });
  });

  describe('12.3 Bernstein–Vazirani algorithm', () => {
    it('recovers hidden bit strings of multiple lengths with probability 1', () => {
      for (const s of ['000', '111', '1010', '01000', '101101']) {
        const res = runBernsteinVaziraniAlgorithm(s, 500, 123);
        expect(res.exactTargetProbability).toBeCloseTo(1, 8);
        expect(res.recoveredBits).toBe(s);
        expect(res.execution.normSquared).toBeCloseTo(1, 8);
      }
      expect(() => runBernsteinVaziraniAlgorithm('10a')).toThrow();
    });
  });

  describe('12.4 Grover search algorithm', () => {
    it('matches theoretical sin^2((2r+1)theta) and demonstrates over-rotation', () => {
      for (const n of [2, 3, 4]) {
        const rec = recommendedGroverIterations(n);
        for (let r = 0; r <= rec + 2; r++) {
          const res = runGroverSearch(n, (1 << n) - 1, r, 1000, 42);
          const theory = computeGroverTheoreticalSuccess(n, r);
          expect(res.simulatedSuccessProb).toBeCloseTo(theory, 8);
          expect(res.discrepancy).toBeLessThan(1e-8);
          expect(res.execution.normSquared).toBeCloseTo(1, 8);
        }
      }

      // Over-rotation on n=3: r=2 (~94.5%) > r=4 (~1.2%)
      const opt = runGroverSearch(3, 5, 2, 1000, 42);
      const over = runGroverSearch(3, 5, 4, 1000, 42);
      expect(opt.simulatedSuccessProb).toBeGreaterThan(0.94);
      expect(over.simulatedSuccessProb).toBeLessThan(0.05);
    });
  });

  describe('12.5 Quantum Fourier Transform (QFT & inverse QFT)', () => {
    it('matches direct DFT for basis, uniform, and complex superpositions and passes round-trip', () => {
      for (const n of [2, 3, 4]) {
        for (const preset of ['basis', 'uniform', 'complex'] as const) {
          const res = runQftExperiment({
            numQubits: n,
            preset,
            basisIndex: 1,
            inverse: false,
            applyInverseAfter: false,
          });
          expect(res.normSquared).toBeCloseTo(1, 8);
          expect(res.dftMaxError).not.toBeNull();
          expect(res.dftMaxError!).toBeLessThan(1e-10);

          const direct = computeDirectDft(res.inputState, false);
          expect(
            areStateVectorsEquivalentUpToGlobalPhase(res.outputState, direct),
          ).toBe(true);

          const roundTrip = runQftExperiment({
            numQubits: n,
            preset,
            basisIndex: 1,
            inverse: false,
            applyInverseAfter: true,
          });
          expect(roundTrip.roundTripEquivalent).toBe(true);
        }
      }
    });
  });

  describe('12.6 Cross-engine validation (1Q, 2Q, 3Q vs n-qubit simulator)', () => {
    it('agrees with existing 1-qubit, 2-qubit, and 3-qubit engines on equivalent circuits', () => {
      // 1-qubit: H -> S -> RY(60 deg)
      const angle = Math.PI / 3;
      const old1 = evaluateCircuit(createBasisPresetState('0'), [
        { id: '1', type: 'gate', gateId: 'H' },
        { id: '2', type: 'gate', gateId: 'S' },
        { id: '3', type: 'gate', gateId: 'RY', angleRad: angle },
      ]);
      const new1 = executeQuantumCircuit({
        numQubits: 1,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'S' } },
          { id: '3', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'RY', angleRad: angle } },
        ],
      });
      expect(new1.probabilities[0]).toBeCloseTo(old1.finalProbabilities.p0, 8);
      expect(new1.probabilities[1]).toBeCloseTo(old1.finalProbabilities.p1, 8);

      // 2-qubit: H1 -> CNOT(1->2)
      const old2 = evaluateTwoQubitCircuit(
        { alpha: { re: 1, im: 0 }, beta: { re: 0, im: 0 }, gamma: { re: 0, im: 0 }, delta: { re: 0, im: 0 } },
        [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', type: 'gate', op: { kind: 'cnot12' } },
        ],
      );
      const new2 = executeQuantumCircuit({
        numQubits: 2,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
        ],
      });
      expect(new2.probabilities[0]).toBeCloseTo(old2.finalProbabilities.p00, 8);
      expect(new2.probabilities[3]).toBeCloseTo(old2.finalProbabilities.p11, 8);

      // 3-qubit: H1 -> CNOT(1->2) -> CNOT(1->3)
      const old3 = evaluateThreeQubitCircuit(createBasisThreeQubitState('000'), [
        { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
        { id: '2', type: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
        { id: '3', type: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
      ]);
      const new3 = executeQuantumCircuit({
        numQubits: 3,
        instructions: [
          { id: '1', kind: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', kind: 'gate', op: { kind: 'cnot', control: 1, target: 2 } },
          { id: '3', kind: 'gate', op: { kind: 'cnot', control: 1, target: 3 } },
        ],
      });
      for (let i = 0; i < 8; i++) {
        expect(new3.probabilities[i]).toBeCloseTo(old3.finalProbabilities[i], 8);
      }
      expect(computeStateNormSquared(new3.finalState)).toBeCloseTo(1, 10);
    });
  });
});
