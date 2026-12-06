import { describe, expect, it } from 'vitest';
import {
  analyzeReducedDensityMatrix,
  applyTwoQubitGate,
  areTwoQubitStatesEquivalentUpToGlobalPhase,
  classifyPureEntanglement,
  collapseTwoQubitToBasis,
  computeBellCorrelations,
  computeJointProbabilities,
  computeMatrix4x4UnitarityError,
  computePureStateConcurrence,
  computeReducedDensityMatrices,
  computeTwoQubitDensityMatrix,
  createBasisTwoQubitState,
  createBellState,
  createPartialEntangledState,
  createProductState,
  createTwoQubitGateMatrix,
  evaluateTwoQubitCircuit,
  normalizeTwoQubitState,
  partialTraceQubit1,
  partialTraceQubit2,
  sampleJointMeasurements,
  twoQubitInnerProduct,
  twoQubitNormSquared,
  validateTwoQubitState,
  type BellStateId,
  type TwoQubitGateOp,
} from '../calculations/quantumEntanglement';
import {
  cExpI,
  cMul,
  complex,
  createBasisPresetState,
} from '../calculations/quantumInformation';

describe('Quantum Entanglement & Density Matrix Engine (Two-Qubit)', () => {
  describe('A. Two-qubit state mathematics & tensor-product ordering', () => {
    it('constructs basis and product states with Qubit 1 ⊗ Qubit 2 ordering', () => {
      const oneZero = createProductState(
        createBasisPresetState('1'),
        createBasisPresetState('0'),
      );
      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          oneZero,
          createBasisTwoQubitState('10'),
        ),
      ).toBe(true);

      const zeroOne = createProductState(
        createBasisPresetState('0'),
        createBasisPresetState('1'),
      );
      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          zeroOne,
          createBasisTwoQubitState('01'),
        ),
      ).toBe(true);

      const overlap = twoQubitInnerProduct(oneZero, zeroOne);
      expect(overlap.re).toBeCloseTo(0, 10);
      expect(overlap.im).toBeCloseTo(0, 10);
    });

    it('normalizes arbitrary amplitudes and preserves global-phase equivalence', () => {
      const s = normalizeTwoQubitState(
        complex(1, 1),
        complex(0, 0),
        complex(0, 2),
        complex(2, 0),
      );
      expect(twoQubitNormSquared(s)).toBeCloseTo(1, 10);
      expect(() => validateTwoQubitState(s)).not.toThrow();

      const phase = cExpI(1.7);
      const sPhased = normalizeTwoQubitState(
        cMul(phase, s.alpha),
        cMul(phase, s.beta),
        cMul(phase, s.gamma),
        cMul(phase, s.delta),
      );
      expect(areTwoQubitStatesEquivalentUpToGlobalPhase(s, sPhased)).toBe(true);
    });
  });

  describe('B. Two-qubit gates, unitarity, and basis transformations', () => {
    it('verifies unitarity ||U†U - I||_F < 1e-10 for all single and controlled gates', () => {
      const ops: TwoQubitGateOp[] = [
        { kind: 'single', target: 1, gateId: 'H' },
        { kind: 'single', target: 2, gateId: 'RY', angleRad: Math.PI / 3 },
        { kind: 'cnot12' },
        { kind: 'cnot21' },
        { kind: 'cz' },
        { kind: 'cp', angleRad: Math.PI / 4 },
      ];
      for (const op of ops) {
        const U = createTwoQubitGateMatrix(op);
        expect(computeMatrix4x4UnitarityError(U)).toBeLessThan(1e-10);
      }
    });

    it('implements CNOT(1->2) and CNOT(2->1) distinctly and self-inversely', () => {
      const s10 = createBasisTwoQubitState('10');
      const s01 = createBasisTwoQubitState('01');

      const c12On10 = applyTwoQubitGate(s10, { kind: 'cnot12' }).state;
      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          c12On10,
          createBasisTwoQubitState('11'),
        ),
      ).toBe(true);
      const c12Twice = applyTwoQubitGate(c12On10, { kind: 'cnot12' }).state;
      expect(areTwoQubitStatesEquivalentUpToGlobalPhase(c12Twice, s10)).toBe(true);

      const c21On01 = applyTwoQubitGate(s01, { kind: 'cnot21' }).state;
      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          c21On01,
          createBasisTwoQubitState('11'),
        ),
      ).toBe(true);

      const c21On10 = applyTwoQubitGate(s10, { kind: 'cnot21' }).state;
      expect(areTwoQubitStatesEquivalentUpToGlobalPhase(c21On10, s10)).toBe(true);
    });

    it('applies CZ and CP(pi) = CZ accurately', () => {
      const plusPlus = createProductState(
        createBasisPresetState('+'),
        createBasisPresetState('+'),
      );
      const czState = applyTwoQubitGate(plusPlus, { kind: 'cz' }).state;
      const cpPiState = applyTwoQubitGate(plusPlus, {
        kind: 'cp',
        angleRad: Math.PI,
      }).state;

      expect(areTwoQubitStatesEquivalentUpToGlobalPhase(czState, cpPiState)).toBe(true);
      expect(computePureStateConcurrence(czState)).toBeCloseTo(1, 8);
    });
  });

  describe('C. All four Bell states & G. Pauli correlations', () => {
    const expectedBellProps: Record<
      BellStateId,
      { p00: number; p01: number; p10: number; p11: number; xx: number; yy: number; zz: number }
    > = {
      'Phi+': { p00: 0.5, p01: 0, p10: 0, p11: 0.5, xx: 1, yy: -1, zz: 1 },
      'Phi-': { p00: 0.5, p01: 0, p10: 0, p11: 0.5, xx: -1, yy: 1, zz: 1 },
      'Psi+': { p00: 0, p01: 0.5, p10: 0.5, p11: 0, xx: 1, yy: 1, zz: -1 },
      'Psi-': { p00: 0, p01: 0.5, p10: 0.5, p11: 0, xx: -1, yy: -1, zz: -1 },
    };

    it('verifies normalization, C=1, rho=I/2, purity=0.5, S=1 bit, probabilities, and correlations', () => {
      for (const bellId of ['Phi+', 'Phi-', 'Psi+', 'Psi-'] as const) {
        const state = createBellState(bellId);
        expect(twoQubitNormSquared(state)).toBeCloseTo(1, 10);
        expect(computePureStateConcurrence(state)).toBeCloseTo(1, 8);
        expect(classifyPureEntanglement(computePureStateConcurrence(state))).toBe(
          'maximally-entangled',
        );

        const { rho1, rho2 } = computeReducedDensityMatrices(state);
        const a1 = analyzeReducedDensityMatrix(rho1);
        const a2 = analyzeReducedDensityMatrix(rho2);

        expect(a1.purity).toBeCloseTo(0.5, 8);
        expect(a2.purity).toBeCloseTo(0.5, 8);
        expect(a1.vonNeumannEntropyBits).toBeCloseTo(1, 8);
        expect(a2.vonNeumannEntropyBits).toBeCloseTo(1, 8);
        expect(a1.blochVector.magnitude).toBeCloseTo(0, 8);
        expect(a2.blochVector.magnitude).toBeCloseTo(0, 8);

        const probs = computeJointProbabilities(state);
        const exp = expectedBellProps[bellId];
        expect(probs.p00).toBeCloseTo(exp.p00, 8);
        expect(probs.p01).toBeCloseTo(exp.p01, 8);
        expect(probs.p10).toBeCloseTo(exp.p10, 8);
        expect(probs.p11).toBeCloseTo(exp.p11, 8);

        const corr = computeBellCorrelations(state);
        expect(corr.xx).toBeCloseTo(exp.xx, 8);
        expect(corr.yy).toBeCloseTo(exp.yy, 8);
        expect(corr.zz).toBeCloseTo(exp.zz, 8);
      }
    });

    it('verifies pre-measurement correlations of gate-prepared Bell states and post-collapse loss of XX/YY', () => {
      const zero = createBasisTwoQubitState('00');
      const gatePreps: Record<BellStateId, ReturnType<typeof evaluateTwoQubitCircuit>['finalState']> = {
        'Phi+': evaluateTwoQubitCircuit(zero, [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', type: 'gate', op: { kind: 'cnot12' } },
        ]).finalState,
        'Phi-': evaluateTwoQubitCircuit(zero, [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
          { id: '2', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '3', type: 'gate', op: { kind: 'cnot12' } },
        ]).finalState,
        'Psi+': evaluateTwoQubitCircuit(zero, [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', type: 'gate', op: { kind: 'cnot12' } },
          { id: '3', type: 'gate', op: { kind: 'single', target: 2, gateId: 'X' } },
        ]).finalState,
        'Psi-': evaluateTwoQubitCircuit(zero, [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'X' } },
          { id: '2', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '3', type: 'gate', op: { kind: 'cnot12' } },
          { id: '4', type: 'gate', op: { kind: 'single', target: 2, gateId: 'X' } },
        ]).finalState,
      };

      for (const bellId of ['Phi+', 'Phi-', 'Psi+', 'Psi-'] as const) {
        const corr = computeBellCorrelations(gatePreps[bellId]);
        const exp = expectedBellProps[bellId];
        expect(corr.xx).toBeCloseTo(exp.xx, 8);
        expect(corr.yy).toBeCloseTo(exp.yy, 8);
        expect(corr.zz).toBeCloseTo(exp.zz, 8);
      }

      // After Z-basis collapse, |00> or |11> loses XX and YY coherence
      const collapsed = collapseTwoQubitToBasis('00');
      const postCorr = computeBellCorrelations(collapsed);
      expect(postCorr.xx).toBeCloseTo(0, 8);
      expect(postCorr.yy).toBeCloseTo(0, 8);
      expect(postCorr.zz).toBeCloseTo(1, 8);
    });
  });

  describe('D. Partial entanglement family |psi(theta)> = cos(theta)|00> + sin(theta)|11>', () => {
    it('satisfies C = |sin(2*theta)| and is invariant under global phase', () => {
      for (const deg of [0, 15, 30, 45, 60, 90]) {
        const rad = (deg * Math.PI) / 180;
        const state = createPartialEntangledState(rad);
        const c = computePureStateConcurrence(state);
        expect(c).toBeCloseTo(Math.abs(Math.sin(2 * rad)), 8);

        const phased = normalizeTwoQubitState(
          cMul(cExpI(0.9), state.alpha),
          state.beta,
          state.gamma,
          cMul(cExpI(0.9), state.delta),
        );
        expect(computePureStateConcurrence(phased)).toBeCloseTo(c, 8);
      }
    });
  });

  describe('E. Reduced density matrices & explicit partial trace agreement', () => {
    it('matches explicit partial trace against AA† and AᵀA* and satisfies Hermiticity/PSD/entropy equality', () => {
      const state = normalizeTwoQubitState(
        complex(0.6, 0.2),
        complex(-0.3, 0.1),
        complex(0.2, -0.4),
        complex(0.5, 0.3),
      );
      const rhoFull = computeTwoQubitDensityMatrix(state);
      const pt1 = partialTraceQubit2(rhoFull);
      const pt2 = partialTraceQubit1(rhoFull);
      const { rho1, rho2 } = computeReducedDensityMatrices(state);

      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          expect(pt1[i][j].re).toBeCloseTo(rho1[i][j].re, 10);
          expect(pt1[i][j].im).toBeCloseTo(rho1[i][j].im, 10);
          expect(pt2[i][j].re).toBeCloseTo(rho2[i][j].re, 10);
          expect(pt2[i][j].im).toBeCloseTo(rho2[i][j].im, 10);
        }
      }

      const a1 = analyzeReducedDensityMatrix(rho1);
      const a2 = analyzeReducedDensityMatrix(rho2);
      expect(a1.trace).toBeCloseTo(1, 10);
      expect(a2.trace).toBeCloseTo(1, 10);
      expect(a1.hermiticityError).toBeLessThan(1e-10);
      expect(a2.hermiticityError).toBeLessThan(1e-10);
      expect(a1.isPositiveSemidefinite).toBe(true);
      expect(a2.isPositiveSemidefinite).toBe(true);
      expect(a1.vonNeumannEntropyBits).toBeCloseTo(a2.vonNeumannEntropyBits, 8);
    });
  });

  describe('F. Joint measurement, seeded reproducibility & collapse', () => {
    it('samples Bell |Phi+> only into 00 and 11 with statistical convergence over 10,000 shots', () => {
      const phiPlus = createBellState('Phi+');
      const r1 = sampleJointMeasurements(phiPlus, 10000, 99);
      const r2 = sampleJointMeasurements(phiPlus, 10000, 99);

      expect(r1.counts['01']).toBe(0);
      expect(r1.counts['10']).toBe(0);
      expect(r1.counts['00'] + r1.counts['11']).toBe(10000);
      expect(r1.counts['00']).toBe(r2.counts['00']);
      expect(r1.diffs['00']).toBeLessThan(0.02);
      expect(r1.diffs['11']).toBeLessThan(0.02);

      const collapsed = collapseTwoQubitToBasis('11');
      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          collapsed,
          createBasisTwoQubitState('11'),
        ),
      ).toBe(true);
    });
  });

  describe('H. Ordered two-qubit circuit evaluation', () => {
    it('prepares |Phi+> from |00> via H(q1) -> CNOT(q1->q2) and tracks intermediate trace', () => {
      const zero = createBasisTwoQubitState('00');
      const res = evaluateTwoQubitCircuit(zero, [
        { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
        { id: '2', type: 'gate', op: { kind: 'cnot12' } },
      ]);

      expect(
        areTwoQubitStatesEquivalentUpToGlobalPhase(
          res.finalState,
          createBellState('Phi+'),
        ),
      ).toBe(true);
      expect(res.trace).toHaveLength(2);
      expect(res.trace[0].concurrence).toBeCloseTo(0, 8);
      expect(res.trace[1].concurrence).toBeCloseTo(1, 8);
      expect(res.trace[1].purity1).toBeCloseTo(0.5, 8);
      expect(res.trace[1].purity2).toBeCloseTo(0.5, 8);
    });

    it('treats measurement as a non-unitary collapse step in circuit trace', () => {
      const res = evaluateTwoQubitCircuit(
        createBasisTwoQubitState('00'),
        [
          { id: '1', type: 'gate', op: { kind: 'single', target: 1, gateId: 'H' } },
          { id: '2', type: 'gate', op: { kind: 'cnot12' } },
          { id: '3', type: 'measure' },
        ],
        { collapseOnMeasure: true, seed: 42 },
      );
      expect(res.trace[2].isMeasurement).toBe(true);
      expect(
        res.trace[2].measuredOutcome === '00' ||
          res.trace[2].measuredOutcome === '11',
      ).toBe(true);
      expect(res.finalConcurrence).toBeCloseTo(0, 8);
    });
  });

  describe('I. Input validation', () => {
    it('rejects zero-norm states, non-finite amplitudes, invalid targets, and invalid shot counts', () => {
      const z = complex(0, 0);
      expect(() => normalizeTwoQubitState(z, z, z, z)).toThrow();
      expect(() =>
        validateTwoQubitState({
          alpha: complex(Number.NaN, 0),
          beta: z,
          gamma: z,
          delta: z,
        }),
      ).toThrow();
      expect(() =>
        createTwoQubitGateMatrix({
          kind: 'single',
          target: 3 as unknown as 1,
          gateId: 'X',
        }),
      ).toThrow();
      expect(() =>
        sampleJointMeasurements(createBasisTwoQubitState('00'), 0),
      ).toThrow();
    });
  });
});
