import { describe, expect, it } from 'vitest';
import {
  computeChshCorrelation,
  DEFAULT_CHSH_ANGLES_DEG,
  evaluateChshExperiment,
  sampleChshExperiment,
} from '../calculations/chshBell';
import {
  analyzeDensityMatrix,
  applySingleQubitNoiseChannel,
  computeFidelity,
  computeKrausCompletenessError4x4,
  computeMixedStateConcurrence,
  computeTraceDistance,
  createDensityMatrixFromPureState,
  createMaximallyMixed4x4,
  createMixedBellWhiteNoise,
  createSeparableMixedState,
  createSingleQubitKrausOperators,
  evolveDensityMatrixUnitary,
  liftKrausOperatorsToTwoQubit,
  validateDensityMatrix,
} from '../calculations/quantumDensityMatrix';
import {
  createBasisTwoQubitState,
  createBellState,
  type Matrix4x4,
} from '../calculations/quantumEntanglement';
import { complex } from '../calculations/quantumInformation';

describe('Milestone 6 — General Density Matrices, Kraus Noise, Concurrence & CHSH', () => {
  describe('A. Density-matrix validation', () => {
    it('accepts valid pure and maximally mixed density matrices', () => {
      const pure = createDensityMatrixFromPureState(createBellState('Phi+'));
      const mixed = createMaximallyMixed4x4();
      expect(() => validateDensityMatrix(pure)).not.toThrow();
      expect(() => validateDensityMatrix(mixed)).not.toThrow();
    });

    it('rejects non-Hermitian, non-unit-trace, non-PSD, and non-finite matrices', () => {
      const valid = createMaximallyMixed4x4();

      // Bad trace
      const badTrace = valid.map((r) => [...r]) as unknown as Matrix4x4;
      (badTrace[0] as unknown as Array<ReturnType<typeof complex>>)[0] = complex(0.5, 0);
      expect(() => validateDensityMatrix(badTrace)).toThrow();

      // Non-Hermitian
      const nonHerm = valid.map((r) => [...r]) as unknown as Matrix4x4;
      (nonHerm[0] as unknown as Array<ReturnType<typeof complex>>)[1] = complex(0.1, 0);
      expect(() => validateDensityMatrix(nonHerm)).toThrow();

      // Negative eigenvalue (unit trace Hermitian, but [-0.2, 0.4, 0.4, 0.4])
      const negEig: Matrix4x4 = [
        [complex(-0.2), complex(0), complex(0), complex(0)],
        [complex(0), complex(0.4), complex(0), complex(0)],
        [complex(0), complex(0), complex(0.4), complex(0)],
        [complex(0), complex(0), complex(0), complex(0.4)],
      ];
      expect(() => validateDensityMatrix(negEig)).toThrow();

      // Non-finite
      const nanMat = valid.map((r) => [...r]) as unknown as Matrix4x4;
      (nanMat[1] as unknown as Array<{ re: number; im: number }>)[1] = {
        re: Number.NaN,
        im: 0,
      };
      expect(() => validateDensityMatrix(nanMat)).toThrow();
    });
  });

  describe('B. Density-matrix calculations (purity, entropy, fidelity, trace distance, unitary evolution)', () => {
    it('computes exact purity, entropy, reduced states, fidelity, and trace distance', () => {
      const phiPlus = createDensityMatrixFromPureState(createBellState('Phi+'));
      const maxMixed = createMaximallyMixed4x4();
      const s00 = createDensityMatrixFromPureState(createBasisTwoQubitState('00'));
      const s11 = createDensityMatrixFromPureState(createBasisTwoQubitState('11'));

      const aBell = analyzeDensityMatrix(phiPlus);
      expect(aBell.purity).toBeCloseTo(1, 8);
      expect(aBell.isPure).toBe(true);
      expect(aBell.vonNeumannEntropyBits).toBeCloseTo(0, 8);
      expect(aBell.reduced1.purity).toBeCloseTo(0.5, 8);
      expect(aBell.reduced2.purity).toBeCloseTo(0.5, 8);

      const aMix = analyzeDensityMatrix(maxMixed);
      expect(aMix.purity).toBeCloseTo(0.25, 8);
      expect(aMix.isPure).toBe(false);
      expect(aMix.vonNeumannEntropyBits).toBeCloseTo(2, 8);
      expect(aMix.eigenvalues[0]).toBeCloseTo(0.25, 8);

      expect(computeFidelity(phiPlus, phiPlus)).toBeCloseTo(1, 7);
      expect(computeFidelity(s00, s11)).toBeCloseTo(0, 7);
      expect(computeTraceDistance(s00, s00)).toBeCloseTo(0, 7);
      expect(computeTraceDistance(s00, s11)).toBeCloseTo(1, 7);

      // Unitary evolution: H1 + CNOT12 maps |00><00| to |Phi+><Phi+|
      const afterH = evolveDensityMatrixUnitary(s00, {
        kind: 'single',
        target: 1,
        gateId: 'H',
      });
      const afterCnot = evolveDensityMatrixUnitary(afterH, { kind: 'cnot12' });
      expect(computeFidelity(afterCnot, phiPlus)).toBeCloseTo(1, 7);
    });
  });

  describe('C & D. Kraus operators and independent noise-channel verification', () => {
    it('verifies Kraus completeness Σ K†K = I at boundaries and interior probabilities', () => {
      for (const ch of [
        'bit-flip',
        'phase-flip',
        'depolarizing',
        'amplitude-damping',
      ] as const) {
        for (const p of [0, 0.35, 1]) {
          for (const target of [1, 2] as const) {
            const k2 = createSingleQubitKrausOperators(ch, p);
            const k4 = liftKrausOperatorsToTwoQubit(k2, target);
            expect(computeKrausCompletenessError4x4(k4)).toBeLessThan(1e-10);
          }
        }
      }
      expect(() => createSingleQubitKrausOperators('depolarizing', -0.1)).toThrow();
      expect(() => createSingleQubitKrausOperators('bit-flip', 1.2)).toThrow();
    });

    it('matches independent analytic mixtures for bit-flip, phase-flip, depolarizing, and amplitude damping', () => {
      const phiPlus = createDensityMatrixFromPureState(createBellState('Phi+'));
      const psiPlus = createDensityMatrixFromPureState(createBellState('Psi+'));
      const phiMinus = createDensityMatrixFromPureState(createBellState('Phi-'));
      const psiMinus = createDensityMatrixFromPureState(createBellState('Psi-'));

      // Bit-flip on q1 of |Phi+> -> 0.7|Phi+><Phi+| + 0.3|Psi+><Psi+|
      const bitOut = applySingleQubitNoiseChannel(phiPlus, 'bit-flip', 0.3, 1).rho;
      expect(computeFidelity(bitOut, phiPlus)).toBeCloseTo(0.7, 6);
      expect(computeFidelity(bitOut, psiPlus)).toBeCloseTo(0.3, 6);

      // Phase-flip on q1 of |Phi+> -> 0.75|Phi+><Phi+| + 0.25|Phi-><Phi-|
      const phaseOut = applySingleQubitNoiseChannel(phiPlus, 'phase-flip', 0.25, 1).rho;
      expect(computeFidelity(phaseOut, phiPlus)).toBeCloseTo(0.75, 6);
      expect(computeFidelity(phaseOut, phiMinus)).toBeCloseTo(0.25, 6);

      // Depolarizing on q1 of |Phi+> -> (1-p)|Phi+> + (p/3)(|Psi+> + |Psi-> + |Phi->)
      const pDep = 0.3;
      const depOut = applySingleQubitNoiseChannel(phiPlus, 'depolarizing', pDep, 1).rho;
      expect(computeFidelity(depOut, phiPlus)).toBeCloseTo(1 - pDep, 6);
      expect(computeFidelity(depOut, psiPlus)).toBeCloseTo(pDep / 3, 6);
      expect(computeFidelity(depOut, psiMinus)).toBeCloseTo(pDep / 3, 6);
      expect(computeFidelity(depOut, phiMinus)).toBeCloseTo(pDep / 3, 6);

      // Amplitude damping on |11> targeting q1 vs q2
      const s11 = createDensityMatrixFromPureState(createBasisTwoQubitState('11'));
      const dampQ1 = applySingleQubitNoiseChannel(s11, 'amplitude-damping', 0.6, 1).rho;
      const aDamp1 = analyzeDensityMatrix(dampQ1);
      expect(aDamp1.jointProbabilities.p01).toBeCloseTo(0.6, 8);
      expect(aDamp1.jointProbabilities.p11).toBeCloseTo(0.4, 8);

      const dampQ2 = applySingleQubitNoiseChannel(s11, 'amplitude-damping', 0.6, 2).rho;
      const aDamp2 = analyzeDensityMatrix(dampQ2);
      expect(aDamp2.jointProbabilities.p10).toBeCloseTo(0.6, 8);
      expect(aDamp2.jointProbabilities.p11).toBeCloseTo(0.4, 8);
    });
  });

  describe('E. Wootters mixed-state concurrence', () => {
    it('matches exact concurrence for product, Bell, maximally mixed, separable mixed, and Werner states', () => {
      expect(
        computeMixedStateConcurrence(
          createDensityMatrixFromPureState(createBasisTwoQubitState('01')),
        ),
      ).toBeCloseTo(0, 7);

      for (const b of ['Phi+', 'Phi-', 'Psi+', 'Psi-'] as const) {
        expect(
          computeMixedStateConcurrence(
            createDensityMatrixFromPureState(createBellState(b)),
          ),
        ).toBeCloseTo(1, 6);
      }

      expect(computeMixedStateConcurrence(createMaximallyMixed4x4())).toBeCloseTo(0, 7);

      const sepMix = createSeparableMixedState(
        [0.5, 0.5],
        [createBasisTwoQubitState('00'), createBasisTwoQubitState('11')],
      );
      expect(computeMixedStateConcurrence(sepMix)).toBeCloseTo(0, 7);

      // Werner state (1-p)|Phi+><Phi+| + p I/4 has C = max(0, 1 - 1.5*p)
      for (const p of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        const werner = createMixedBellWhiteNoise('Phi+', p);
        const expectedC = Math.max(0, 1 - 1.5 * p);
        expect(computeMixedStateConcurrence(werner)).toBeCloseTo(expectedC, 5);
      }

      // Local unitary invariance: (H ⊗ S) preserves concurrence
      const werner02 = createMixedBellWhiteNoise('Phi+', 0.2);
      const localEvolved = evolveDensityMatrixUnitary(
        evolveDensityMatrixUnitary(werner02, {
          kind: 'single',
          target: 1,
          gateId: 'H',
        }),
        { kind: 'single', target: 2, gateId: 'S' },
      );
      expect(computeMixedStateConcurrence(localEvolved)).toBeCloseTo(
        computeMixedStateConcurrence(werner02),
        5,
      );
    });
  });

  describe('F & G. CHSH Bell inequality & finite-shot sampling', () => {
    it('achieves |S| = 2*sqrt(2) for |Phi+> at default angles and distinguishes entanglement from CHSH under noise', () => {
      const phiPlus = createDensityMatrixFromPureState(createBellState('Phi+'));
      const res = evaluateChshExperiment(phiPlus, DEFAULT_CHSH_ANGLES_DEG);
      expect(res.sValue).toBeCloseTo(2 * Math.SQRT2, 6);
      expect(res.absS).toBeCloseTo(2.828427, 5);
      expect(res.violatesClassical).toBe(true);
      expect(res.classification).toBe('quantum-maximum');

      // Product state |00> obeys classical bound |S| <= 2
      const s00 = createDensityMatrixFromPureState(createBasisTwoQubitState('00'));
      const res00 = evaluateChshExperiment(s00, DEFAULT_CHSH_ANGLES_DEG);
      expect(res00.absS).toBeLessThanOrEqual(2 + 1e-8);
      expect(res00.violatesClassical).toBe(false);

      // Depolarizing p=0.40 on |Phi+> yields C > 0 yet |S| <= 2 (entangled but CHSH-local)
      const dep04 = applySingleQubitNoiseChannel(phiPlus, 'depolarizing', 0.4, 1).rho;
      const conc04 = computeMixedStateConcurrence(dep04);
      const chsh04 = evaluateChshExperiment(dep04, DEFAULT_CHSH_ANGLES_DEG);
      expect(conc04).toBeGreaterThan(0.1);
      expect(chsh04.violatesClassical).toBe(false);

      // Real expectation check
      const corr = computeChshCorrelation(phiPlus, 0, Math.PI / 4);
      expect(corr).toBeCloseTo(Math.SQRT1_2, 8);
    });

    it('reproducibly samples finite-shot CHSH correlations with statistical agreement', () => {
      const phiPlus = createDensityMatrixFromPureState(createBellState('Phi+'));
      const r1 = sampleChshExperiment(phiPlus, DEFAULT_CHSH_ANGLES_DEG, 10000, 123);
      const r2 = sampleChshExperiment(phiPlus, DEFAULT_CHSH_ANGLES_DEG, 10000, 123);

      expect(r1.empiricalS).toBe(r2.empiricalS);
      expect(Math.abs(r1.empiricalS - 2 * Math.SQRT2)).toBeLessThan(0.08);
      expect(r1.empiricalViolatesClassical).toBe(true);
    });
  });
});
